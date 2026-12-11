import assert from "node:assert/strict";
import test from "node:test";
import { buildChatMessage } from "./chat.js";
import { createParty, joinParty, leaveParty, retargetParty } from "./party.js";
import { removeConnectedUser, socketsForAlias, upsertConnectedUser } from "./presence.js";
import { cancelQueue, startQueue } from "./queue.js";

const ahri = {
  id: "ahri",
  socketId: "sock-ahri",
  userName: "Ahri",
  alias: "Ahri",
  tag: "LAS",
  profile_icon: 5909,
  status: "online",
};

const jinx = {
  id: "jinx",
  socketId: "sock-jinx",
  userName: "Jinx",
  alias: "Jinx",
  tag: "LAS",
  profile_icon: 29,
  status: "online",
};

test("el primer usuario entra y una reconexión no duplica la lista", () => {
  const users = [];
  assert.equal(upsertConnectedUser(users, ahri), "added");
  assert.equal(upsertConnectedUser(users, { ...ahri, socketId: "sock-2" }), "replaced");
  assert.equal(users.length, 1);
  assert.equal(users[0].socketId, "sock-2");
});

test("salir de la lista con un socket desconocido no borra al último", () => {
  const users = [ahri, jinx];
  assert.equal(removeConnectedUser(users, "nadie"), null);
  assert.deepEqual(users.map((user) => user.id), ["ahri", "jinx"]);
});

test("crear, unirse y salir usan miembros, no un array de sockets", () => {
  const rooms = {};
  createParty(rooms, { partyId: "sala", queue: "swiftplay", member: ahri });
  const joined = joinParty(rooms, { roomId: "sala", member: jinx });
  assert.equal(joined.joined, true);
  assert.equal(rooms.sala.members.length, 2);
  assert.equal(joinParty(rooms, { roomId: "no-existe", member: ahri }).error, "missing");

  const left = leaveParty(rooms, { userId: "jinx", socketId: "sock-jinx" });
  assert.equal(left.closed, false);
  assert.equal(rooms.sala.members.length, 1);
  assert.equal(socketsForAlias([ahri, jinx], "Jinx", "sock-ahri")[0].id, "jinx");
});

test("cambiar de modo conserva la sala y repetir el mismo no la toca", () => {
  const rooms = {};
  createParty(rooms, { partyId: "sala", queue: "swiftplay", member: ahri });
  joinParty(rooms, { roomId: "sala", member: jinx });

  const same = retargetParty(rooms, { userId: "ahri", socketId: "sock-ahri", queue: "swiftplay" });
  assert.equal(same.changed, false);
  assert.equal(rooms.sala.queue, "swiftplay");
  assert.equal(rooms.sala.members.length, 2);

  const next = retargetParty(rooms, { userId: "ahri", socketId: "sock-ahri", queue: "aram" });
  assert.equal(next.changed, true);
  assert.equal(next.room.id, "sala");
  assert.equal(rooms.sala.queue, "aram");
  assert.equal(rooms.sala.members.length, 2);
  assert.equal(retargetParty(rooms, { userId: "nadie", socketId: "no", queue: "aram" }), null);
});

test("si sale el dueño, la sala se cierra", () => {
  const rooms = {};
  createParty(rooms, { partyId: "sala", queue: "swiftplay", member: ahri });
  joinParty(rooms, { roomId: "sala", member: jinx });
  const left = leaveParty(rooms, { userId: "ahri", socketId: "sock-ahri" });
  assert.equal(left.closed, true);
  assert.equal(rooms.sala, undefined);
});

test("cancelar una cola borra esa sala y no la de al lado", () => {
  const queues = [];
  startQueue(queues, "sala-a", 10);
  startQueue(queues, "sala-b", 20);
  assert.equal(startQueue(queues, "sala-a", 99).startedAt, 10);
  assert.equal(cancelQueue(queues, "no-esta"), false);
  assert.equal(queues.length, 2);
  assert.equal(cancelQueue(queues, "sala-b"), true);
  assert.deepEqual(queues.map((item) => item.partyId), ["sala-a"]);
});

test("el mensaje usa el alias de la sesión y descarta el from del cliente", () => {
  const message = buildChatMessage(ahri, { from: "Jinx", to: " Jinx ", content: " hola ", id: "abc-1" }, 50);
  assert.equal(message.from, "Ahri");
  assert.equal(message.to, "Jinx");
  assert.equal(message.content, "hola");
  assert.equal(message.id, "abc-1");
  assert.equal(buildChatMessage(ahri, { to: "Jinx", content: "   " }), null);
});
