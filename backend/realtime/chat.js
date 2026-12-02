const MAX_CONTENT = 2000;

function messageId(value) {
  if (typeof value === "string" && /^[\w-]{1,80}$/.test(value)) return value;
  return null;
}

export function buildChatMessage(sender, raw, now = Date.now()) {
  const to = String(raw?.to ?? "").trim();
  const content = String(raw?.content ?? "").trim();
  if (!sender?.alias || !to || !content) return null;
  return {
    id: messageId(raw?.id),
    from: sender.alias,
    to,
    content: content.slice(0, MAX_CONTENT),
    timestamp: now,
    type: "text",
    isRead: false,
    isDelivered: false,
  };
}
