import { require } from "../utils.js";
import { database } from "../db.js";

const dataBase = database;
const usersCollection = dataBase.collection("users");

//await growthCollection.insertMany(growthRates)

export class dataModel {

  static async getChamps() {
    const champs = await require("././data/champion.json");
    return champs.data;
  }

  static async getChampionFull() {
    const champ = await require("././data/championFull.json");
    return champ.data;
  }

  static async getSkins() {
    const skins = await require("././data/skins_flat.json");
    return skins;
  }

  static async getProfileIcons(locale) {
    const language = locale === "en" ? "en" : "es";
    if (profileIconCache.has(language)) return profileIconCache.get(language);

    const iconsFile = language === "en"
      ? "./data/summoner-icons.en.json"
      : "./data/summoner-icons.json";
    const setsFile = language === "en"
      ? "./data/summoner-icon-sets.en.json"
      : "./data/summoner-icon-sets.json";
    const icons = await require(iconsFile);
    const sets = await require(setsFile);
    const catalog = {
      icons: icons.map((icon) => ({
        id: icon.id,
        title: icon.title ?? "",
        year: icon.yearReleased || 0,
        legacy: Boolean(icon.isLegacy),
        rarity: riotRarity(icon),
      })),
      sets: sets
        .filter((set) => !set.hidden || set.id === 98)
        .map((set, index) => ({
          key: `${set.id === 98 ? "team" : "set"}-${index}`,
          name: set.displayName,
          kind: set.id === 98 ? "team" : "set",
          icons: set.icons,
        })),
    };
    profileIconCache.set(language, catalog);
    return catalog;
  }

  static async getProfileTitles(locale) {
    const language = locale === "en" ? "en" : "es";
    if (profileTitleCache.has(language)) return profileTitleCache.get(language);
    const file = language === "en"
      ? "./data/profile-titles.en.json"
      : "./data/profile-titles.es.json";
    const catalog = await require(file);
    profileTitleCache.set(language, catalog);
    return catalog;
  }

  static async getProfileBorders(locale) {
    const language = locale === "en" ? "en" : "es";
    if (profileBorderCache.has(language)) return profileBorderCache.get(language);
    const file = language === "en"
      ? "./data/profile-borders.en.json"
      : "./data/profile-borders.es.json";
    const catalog = await require(file);
    profileBorderCache.set(language, catalog);
    return catalog;
  }

  static async getProfileBanners(locale) {
    const language = locale === "en" ? "en" : "es";
    if (profileBannerCache.has(language)) return profileBannerCache.get(language);
    const file = language === "en"
      ? "./data/profile-banners.en.json"
      : "./data/profile-banners.es.json";
    const catalog = await require(file);
    profileBannerCache.set(language, catalog);
    return catalog;
  }
}

const profileIconCache = new Map();
const profileTitleCache = new Map();
const profileBannerCache = new Map();
const profileBorderCache = new Map();

function riotRarity(icon) {
  const match = icon.rarities?.find((entry) => entry.region === "riot");
  return match ? match.rarity : 0;
}
