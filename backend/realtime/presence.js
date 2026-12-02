export function toPresenceUser(account, socketId) {
  return {
    id: account.id,
    socketId,
    userName: account.userName || account.alias || "",
    alias: account.alias || account.userName || "",
    tag: account.tag || "",
    title: account.title || "",
    level: account.level ?? 1,
    rank: account.rank || { name: "", points: 0 },
    profile_icon: Number(account.profile_icon) || 0,
    profile_background: account.profile_background || "",
    profile_border: account.profile_border || "",
    status: account.status || "online",
    activity: account.activity || "idle",
  };
}

export function publicPresence(user) {
  const { socketId: _socketId, userName: _userName, ...rest } = user;
  return rest;
}

export function upsertConnectedUser(users, next) {
  const index = users.findIndex((user) => user.id === next.id);
  if (index === -1) {
    users.push(next);
    return "added";
  }
  users[index] = next;
  return "replaced";
}

export function removeConnectedUser(users, socketId) {
  const index = users.findIndex((user) => user.socketId === socketId);
  if (index === -1) return null;
  return users.splice(index, 1)[0];
}

export function findBySocket(users, socketId) {
  return users.find((user) => user.socketId === socketId) ?? null;
}

export function socketsForAlias(users, alias, exceptSocketId) {
  if (!alias) return [];
  return users.filter((user) => user.alias === alias && user.socketId !== exceptSocketId);
}
