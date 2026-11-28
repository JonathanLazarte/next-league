import { randomUUID } from "node:crypto";
import { database } from "../db.js";

const dataBase = database;
const usersCollection = dataBase.collection("users");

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

    const foundUser = await usersCollection.findOne({ userName });

    if (foundUser) {
      return {
        success: false,
        error: "Usuario actualmente registrado"
      }
    }

    const account = newAccount({ userName, password });
    await usersCollection.insertOne(account);
    const { password: _password, ...publicUser } = account;

    return {
      success: true,
      data: { ...publicUser, token: account.id }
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
    const verifyPassword = (inputPassword, userPassword) =>
      inputPassword === userPassword;
    // Verificar contraseña
    const isPasswordValid = await verifyPassword(password, user.password); // Función ficticia
    if (!isPasswordValid) {
      return {
        success: false,
        error:
          "tus credenciales de inicio de sesión no coinciden con una cuenta en nuestro sistema",
      };
    }
    const generateToken = (inputUser) => inputUser.id;
    // Si todo es correcto
    return {
      success: true,
      data: {
        user: user,
        token: generateToken(user), // mocked function para generar token
      },
    };
  }

  static async verifyToken({ token }) {
    const user = await usersCollection.findOne({ id: token }, { projection: { pokemon: 0, items: 0 } })
    if (!user) return {
      success: false,
      error: "Ningun usuario coincide con el token"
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
