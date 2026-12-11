import { randomUUID } from "node:crypto";
import { buildChatMessage } from "./chat.js";
import { createParty, joinParty, leaveParty, publicMember, rebindPartySocket, retargetParty } from "./party.js";
import {
  findBySocket,
  publicPresence,
  removeConnectedUser,
  socketsForAlias,
  toPresenceUser,
  upsertConnectedUser,
} from "./presence.js";
import { cancelQueue, startQueue } from "./queue.js";

const ALLOWED_STATUS = new Set(["online", "away", "offline"]);

function emitUserList(io, users) {
  io.emit("user-list", users.map(publicPresence));
}

function settleLeave(io, socket, state, result) {
  if (!result) return;
  cancelQueue(state.queues, result.partyId);
  if (result.closed) io.to(result.partyId).emit("party:closed");
  else io.to(result.partyId).emit("party:player-left", { player: result.player });
  io.to(result.partyId).emit("queue:updated", {
    status: "idle",
    startedAt: 0,
    estimatedTime: 0,
  });
  socket.leave(result.partyId);
  if (socket.data.partyId === result.partyId) delete socket.data.partyId;
}

export function attachRealtime(io, { users, findSession }) {
  const state = { connectedUsers: [], rooms: {}, queues: [] };

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const session = await findSession(token);
      if (!session) return next(new Error("unauthorized"));
      socket.data.userId = session.userId;
      return next();
    } catch {
      return next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    const announceLeave = () => {
      settleLeave(io, socket, state, leaveParty(state.rooms, { userId, socketId: socket.id }));
    };

    const connectUser = async () => {
      const account = await users.findOne(
        { id: userId },
        { projection: { password: 0, pokemon: 0, items: 0, messages: 0, settings: 0 } },
      );
      if (!account) return;
      const presence = toPresenceUser(account, socket.id);
      upsertConnectedUser(state.connectedUsers, presence);
      const room = rebindPartySocket(state.rooms, userId, socket.id);
      if (room) {
        socket.data.partyId = room.id;
        socket.join(room.id);
      }
      emitUserList(io, state.connectedUsers);
    };
    connectUser().catch((error) => console.error("presence", error));

    socket.on("chat-message", async (raw) => {
      const sender = findBySocket(state.connectedUsers, socket.id);
      const message = buildChatMessage(sender, raw);
      if (!message) return;
      if (!message.id) message.id = randomUUID();
      const targets = socketsForAlias(state.connectedUsers, message.to, socket.id);
      message.isDelivered = targets.length > 0;
      try {
        await users.updateOne({ id: sender.id }, { $push: { messages: message } });
        await users.updateMany(
          { alias: message.to, id: { $ne: sender.id } },
          { $push: { messages: message } },
        );
      } catch (error) {
        console.error("chat-message", error);
      }
      for (const target of targets) io.to(target.socketId).emit("chat-message", message);
      for (const other of state.connectedUsers) {
        if (other.id === sender.id && other.socketId !== socket.id) {
          io.to(other.socketId).emit("chat-message", message);
        }
      }
    });

    socket.on("typing", ({ to, isTyping } = {}) => {
      const sender = findBySocket(state.connectedUsers, socket.id);
      if (!sender) return;
      const payload = { from: sender.alias, isTyping: Boolean(isTyping) };
      for (const target of socketsForAlias(state.connectedUsers, String(to ?? "").trim(), socket.id)) {
        io.to(target.socketId).emit("typing", payload);
      }
    });

    socket.on("user-status-update", ({ status } = {}) => {
      if (!ALLOWED_STATUS.has(status)) return;
      const sender = findBySocket(state.connectedUsers, socket.id);
      if (!sender) return;
      sender.status = status;
      emitUserList(io, state.connectedUsers);
    });

    socket.on("party:create", ({ queue } = {}) => {
      const sender = findBySocket(state.connectedUsers, socket.id);
      if (!sender) return;
      announceLeave();
      const partyId = randomUUID();
      const room = createParty(state.rooms, { partyId, queue, member: { ...sender } });
      socket.data.partyId = partyId;
      socket.join(partyId);
      socket.emit("party:set", {
        partyId,
        queue: room.queue,
        partyOwner: publicMember(sender),
      });
    });

    socket.on("party:queue", ({ queue } = {}) => {
      const sender = findBySocket(state.connectedUsers, socket.id);
      if (!sender) return;
      const existing = retargetParty(state.rooms, { userId: sender.id, socketId: socket.id, queue });
      if (!existing) {
        socket.emit("party:error", { error: "missing", scope: "queue", queue: String(queue ?? "") });
        return;
      }
      socket.data.partyId = existing.room.id;
      socket.join(existing.room.id);
      if (!existing.changed) return;
      const wasSearching = cancelQueue(state.queues, existing.room.id);
      if (wasSearching) {
        io.to(existing.room.id).emit("queue:updated", {
          status: "idle",
          startedAt: 0,
          estimatedTime: 0,
        });
      }
      const owner = existing.room.members.find((item) => item.id === existing.room.ownerId) ?? sender;
      io.to(existing.room.id).emit("party:set", {
        partyId: existing.room.id,
        queue: existing.room.queue,
        partyOwner: publicMember(owner),
      });
    });

    socket.on("party:join", (msg = {}) => {
      const sender = findBySocket(state.connectedUsers, socket.id);
      const roomId = typeof msg === "string" ? msg : msg.roomId;
      if (!sender || !roomId) return;
      if (socket.data.partyId !== roomId) announceLeave();
      const result = joinParty(state.rooms, { roomId, member: { ...sender } });
      if (result.error) {
        socket.emit("party:error", { error: "La sala no existe" });
        return;
      }
      socket.data.partyId = roomId;
      socket.join(roomId);
      socket.emit("party:set", {
        partyId: roomId,
        queue: result.room.queue,
        partyOwner: publicMember(result.room.members.find((item) => item.id === result.room.ownerId)),
      });
      if (result.joined) socket.to(roomId).emit("party:player-joined", { player: publicMember(sender) });
    });

    socket.on("party:leave", () => {
      announceLeave();
    });

    socket.on("queue:start", ({ partyId } = {}) => {
      if (!partyId || socket.data.partyId !== partyId || !state.rooms[partyId]) return;
      const queue = startQueue(state.queues, partyId);
      io.to(partyId).emit("queue:updated", {
        status: "searching",
        startedAt: queue.startedAt,
        estimatedTime: queue.estimatedTime,
      });
    });

    socket.on("queue:cancel", ({ partyId } = {}) => {
      if (!partyId || socket.data.partyId !== partyId) return;
      cancelQueue(state.queues, partyId);
      io.to(partyId).emit("queue:updated", { status: "idle", startedAt: 0, estimatedTime: 0 });
    });

    socket.on("disconnect", () => {
      removeConnectedUser(state.connectedUsers, socket.id);
      emitUserList(io, state.connectedUsers);
      announceLeave();
    });
  });

  return state;
}
