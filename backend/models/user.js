import { database } from "../db.js";

const dataBase = database;
const usersCollection = dataBase.collection("users");



export class userModel {


  static async getUserData({ token }) {
    //const foundUser = usersDB.find(user => user.userName == body.userName && user.password == body.password)
    const user = await usersCollection.findOne(
      { id: token }, // Filtro: busca el usuario por su ID
      { projection: { pokemon: 0, items: 0 } }, // Proyección: excluye 'pokemon'
    );
    if (user) {
      return user;
    } else {
      return { message: "Usuario no encontrado" };
    }
  }

  static async getAllOwned({ id }) {
    const result = await usersCollection.findOne(
      { id: id }, // Filtro: busca el usuario por su ID
      { projection: { champions: 1, _id: 0 } }, // Proyección: trae solo 'pokemon'
    );
    const championsOwneds = result?.champions;

    return championsOwneds;
  }


  static async getUserIcons({ id }) {
    const result = await usersCollection.findOne(
      { id },
      { projection: { icons: 1, _id: 0 } },
    );
    return result?.icons ?? [];
  }

  static async getUserSkins({ userID }) {
    const userData = await usersCollection.findOne(
      { id: userID },
      { projection: { skins: 1, _id: 0 } },
    );
    if (userData) {
      return userData.skins
        ? userData.skins
        : { error: "El usuario aun no cuenta con items" };
    } else {
      return { error: "No se ha encontrado el usuario" };
    }
  }

  static async saveSettings({ userId, settings }) {
    let result = await usersCollection.updateOne(
      { id: userId },
      { $set: { settings } },
    );

    return result;
  }

  static async saveIdentity({ userId, profile_icon, title, profile_title, profile_banner, profile_border }) {
    if (!userId || userId === "guest-token") return { matchedCount: 0 };
    return usersCollection.updateOne(
      { id: userId },
      {
        $set: {
          profile_icon: String(profile_icon ?? ""),
          title: String(title ?? "").slice(0, 80),
          profile_title: String(profile_title ?? "").slice(0, 80),
          profile_banner: String(profile_banner ?? "").slice(0, 120),
          profile_border: String(profile_border ?? "").slice(0, 80),
        },
      },
    );
  }
}
