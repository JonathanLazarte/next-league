import { randomBytes, randomUUID } from "node:crypto";
import { database } from "../db.js";
import { hashToken, sessionIsActive, sessionRecord } from "./session.js";
import { checkPassword, hashPassword, isPasswordHash, passwordLengthError } from "./password.js";

const dataBase = database;
const usersCollection = dataBase.collection("users");
const sessionsCollection = dataBase.collection("sessions");

function publicAccount(user) {
  if (!user) return user;
  const { password: _password, ...rest } = user;
  return rest;
}

const STARTER_ICON_IDS = ["5909", "29", "23", "7", "18", "20"];

function newAccount({ userName, password }) {
  const id = randomUUID();
  return {
    userName,
    password,
    id,
    alias: userName,
    tag: "LAS",
    title: "Novice",
    status: "online",
    champions: [{ id: "Ahri" }, { id: "Jinx" }, { id: "Kennen" }, { id: "Shen" }, { id: "Darius" }],
    skins: [],
    icons: STARTER_ICON_IDS.map((iconId) => ({ id: iconId })),
    messages: [],
    level: 1,
    EXP: 0,
    BE: 2000000,
    RP: 300000,
    rank: {
      name: "Bronze",
      level: 4,
      points: 100,
    },
    profile_icon: "5909",
    profile_background: "Aatrox_30",
    profile_border: "theme-7-border",
    profile_banner: "",
    profile_title: "",
    settings: {
      language: "en",
      sound: {
        master: { volume: 1, muted: false },
        sfx: { volume: 2, muted: false },
        music: { volume: 0.5, muted: false },
      },
      theme: "dark",
    },
  };
}

export class authModel {
  static async registerUser({ body }) {
    const userName = String(body?.userName ?? "").trim();
    const password = String(body?.password ?? "");
    if (!userName || !password) {
      return { success: false, error: "Usuario y contraseña son obligatorios" };
    }
    const lengthError = passwordLengthError(password);
    if (lengthError) return { success: false, error: lengthError };

    const foundUser = await usersCollection.findOne({ userName });

    if (foundUser) {
      return {
        success: false,
        error: "Usuario actualmente registrado"
      }
    }

    const account = newAccount({ userName, password: await hashPassword(password) });
    await usersCollection.insertOne(account);
    const token = await authModel.issueSession(account.id);

    return {
      success: true,
      data: { user: publicAccount(account), token }
    };
  }

  static async loginUser({ body }) {
    //const foundUser = usersDB.find(user => user.userName == body.userName && user.password == body.password)
    const user = await usersCollection.findOne(
      { userName: body.userName },
      { projection: { pokemon: 0, items: 0 } },
    );
    const { userName: username, password } = body;

    // Buscar usuario en la base de datos
    if (!user) {
      return {
        success: false,
        error:
          "tus credenciales de inicio de sesión no coinciden con una cuenta en nuestro sistema",
      };
    }
    const passwordCheck = await checkPassword(password, user.password);
    if (!passwordCheck.ok) {
      return {
        success: false,
        error:
          "tus credenciales de inicio de sesión no coinciden con una cuenta en nuestro sistema",
      };
    }
    if (passwordCheck.upgrade) {
      await usersCollection.updateOne(
        { id: user.id },
        { $set: { password: await hashPassword(password) } },
      );
    }
    const token = await authModel.issueSession(user.id);
    return {
      success: true,
      data: {
        user: publicAccount(user),
        token,
      },
    };
  }

  static async enterGuest() {
    const user = await usersCollection.findOne(
      { userName: "Invitado" },
      { projection: { pokemon: 0, items: 0 } },
    );
    if (!user) {
      return { success: false, error: "La cuenta de invitado no está disponible" };
    }
    if (!isPasswordHash(user.password)) {
      const retired = randomBytes(24).toString("base64url");
      await usersCollection.updateOne(
        { id: user.id },
        { $set: { password: await hashPassword(retired) } },
      );
    }
    const token = await authModel.issueSession(user.id);
    return { success: true, data: { user: publicAccount(user), token } };
  }

  static async issueSession(userId) {
    const issued = sessionRecord(userId);
    await sessionsCollection.insertOne(issued.document);
    return issued.token;
  }

  static async findSession(token) {
    if (!token || typeof token !== "string") return null;
    const document = await sessionsCollection.findOne({ tokenHash: hashToken(token) });
    if (!sessionIsActive(document)) return null;
    return { userId: document.userId };
  }

  static async revokeSession(token) {
    if (!token || typeof token !== "string") return;
    await sessionsCollection.deleteOne({ tokenHash: hashToken(token) });
  }

  static async verifyToken({ token }) {
    const session = await authModel.findSession(token);
    if (!session) return {
      success: false,
      error: "unauthorized"
    }
    const user = await usersCollection.findOne(
      { id: session.userId },
      { projection: { pokemon: 0, items: 0, password: 0 } },
    )
    if (!user) return {
      success: false,
      error: "unauthorized"
    }
    return {
      success: true,
      data: {
        user,
        token
      }
    };
  }
}
