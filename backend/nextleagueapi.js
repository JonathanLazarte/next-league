import express from "express";
import logger from "morgan";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { connectDatabase, database } from "./db.js";
import { corsMiddleware } from "./middlewares/cors.js";
import { authModel } from "./models/auth.js";
import { attachRealtime } from "./realtime/attachRealtime.js";
import { authRouter } from "./routes/auth.js";
import { connectionRouter } from "./routes/connection.js";
import { dataRouter } from "./routes/data.js";
import { storeRouter } from "./routes/store.js";
import { userRouter } from "./routes/user.js";

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      "https://next-league-client.vercel.app",
      "https://next-league.vercel.app",
      "http://localhost:3000",
      "http://localhost:3001",
    ],
    methods: ["GET", "POST"],
  },
  connectionStateRecovery: {},
});

const PORT = process.env.PORT ?? 3050;

app.use(corsMiddleware());
app.use(logger("dev"));
app.use(express.json());
app.get(["/health", "/api/v1/health"], (_req, res) => {
  res.status(200).json({ status: "ok", uptime: process.uptime(), timestamp: Date.now() });
});
app.use("/api/v1/data", dataRouter);
app.use("/api/v1/store", storeRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/connection", connectionRouter);

async function start() {
  await connectDatabase();
  console.log("Pinged your deployment. You successfully connected to MongoDB!");
  attachRealtime(io, {
    users: database.collection("users"),
    findSession: (token) => authModel.findSession(token),
  });
  server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
