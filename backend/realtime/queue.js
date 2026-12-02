export function startQueue(queues, partyId, now = Date.now()) {
  if (!partyId) return null;
  const existing = queues.find((item) => item.partyId === partyId);
  if (existing) return existing;
  const created = { partyId, startedAt: now, estimatedTime: 45 };
  queues.push(created);
  return created;
}

export function cancelQueue(queues, partyId) {
  const index = queues.findIndex((item) => item.partyId === partyId);
  if (index === -1) return false;
  queues.splice(index, 1);
  return true;
}
