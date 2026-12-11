const MEMBER_STATUS = new Set(["online", "away", "busy", "offline"]);

export function publicMember(member) {
  return {
    userId: member.id,
    userName: member.userName,
    alias: member.alias,
    profile_icon: member.profile_icon,
    status: MEMBER_STATUS.has(member.status) ? member.status : "online",
    tag: member.tag,
    unreadCount: 0,
  };
}

export function findParty(rooms, { userId, socketId }) {
  for (const room of Object.values(rooms)) {
    const member = room.members.find((item) => item.id === userId || item.socketId === socketId);
    if (member) return room;
  }
  return null;
}

export function createParty(rooms, { partyId, queue, member }) {
  rooms[partyId] = {
    id: partyId,
    queue: String(queue ?? ""),
    ownerId: member.id,
    members: [member],
  };
  return rooms[partyId];
}

export function joinParty(rooms, { roomId, member }) {
  const room = rooms[roomId];
  if (!room) return { error: "missing" };
  const existing = room.members.find((item) => item.id === member.id);
  if (existing) {
    existing.socketId = member.socketId;
    return { room, joined: false };
  }
  room.members.push(member);
  return { room, joined: true };
}

export function leaveParty(rooms, { userId, socketId }) {
  const room = findParty(rooms, { userId, socketId });
  if (!room) return null;
  const index = room.members.findIndex((item) => item.id === userId || item.socketId === socketId);
  if (index === -1) return null;
  const member = room.members[index];
  const ownerLeft = member.id === room.ownerId;
  room.members.splice(index, 1);
  const closed = ownerLeft || room.members.length === 0;
  const partyId = room.id;
  const queue = room.queue;
  if (closed) delete rooms[partyId];
  return { partyId, queue, player: publicMember(member), closed };
}

export function retargetParty(rooms, { userId, socketId, queue }) {
  const room = findParty(rooms, { userId, socketId });
  if (!room) return null;
  const nextQueue = String(queue ?? "");
  if (room.queue === nextQueue) return { room, changed: false };
  room.queue = nextQueue;
  return { room, changed: true };
}

export function rebindPartySocket(rooms, userId, socketId) {
  const room = findParty(rooms, { userId, socketId: "" });
  if (!room) return null;
  const member = room.members.find((item) => item.id === userId);
  if (!member) return null;
  member.socketId = socketId;
  return room;
}
