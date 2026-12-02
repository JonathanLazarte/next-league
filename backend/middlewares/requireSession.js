import { authModel } from "../models/auth.js";

export async function requireSession(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
    const session = await authModel.findSession(token);
    if (!session) return res.status(401).json({ error: "unauthorized" });
    req.userId = session.userId;
    req.sessionToken = token;
    return next();
  } catch {
    return res.status(401).json({ error: "unauthorized" });
  }
}
