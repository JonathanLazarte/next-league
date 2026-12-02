import { require } from "../utils.js";

const ICON_PRICE_BY_RARITY = {
  0: { rp: 250, be: 1500 },
  1: { rp: 250, be: 1500 },
  2: { rp: 520, be: 3250 },
  3: { rp: 750, be: 4800 },
  4: { rp: 1350, be: 10200 },
  5: { rp: 1820, be: 13500 },
  6: { rp: 2450, be: 18000 },
  7: { rp: 3250, be: 24000 },
};

let champions;
let skinsById;
let iconsById;

async function loadCatalogs() {
  if (champions && skinsById && iconsById) return;
  const champFile = await require("./data/champion.json");
  const skins = await require("./data/skins_flat.json");
  const icons = await require("./data/summoner-icons.json");
  champions = champFile.data;
  skinsById = new Map(skins.map((skin) => [String(skin.id), skin]));
  iconsById = new Map(icons.map((icon) => [String(icon.id), icon]));
}

function iconRarity(icon) {
  const match = icon.rarities?.find((entry) => entry.region === "riot");
  return match ? Number(match.rarity) : 0;
}

function priced(rp, be) {
  return {
    rp: Number.isFinite(rp) && rp > 0 ? rp : null,
    be: Number.isFinite(be) && be > 0 ? be : null,
  };
}

export function priceForCoin(quote, coin) {
  if (!quote || (coin !== "BE" && coin !== "RP")) return null;
  const price = quote[coin.toLowerCase()];
  return Number.isFinite(price) && price > 0 ? price : null;
}

export async function quoteItem(type, itemId) {
  await loadCatalogs();
  const id = String(itemId ?? "");
  if (type === "champion") {
    const champion = champions[id];
    if (!champion?.price) return null;
    return priced(Number(champion.price.rp), Number(champion.price.be));
  }
  if (type === "skin") {
    const skin = skinsById.get(id);
    if (!skin) return null;
    return priced(Number(skin.value), null);
  }
  if (type === "icon") {
    const icon = iconsById.get(id);
    if (!icon) return null;
    const row = ICON_PRICE_BY_RARITY[iconRarity(icon)];
    if (!row) return null;
    return priced(row.rp, row.be);
  }
  return null;
}

export function debitUpdate({ userId, type, itemId, coin, price, purchaseDate }) {
  const id = String(itemId);
  const ownedField = type === "champion" ? "champions.id" : type === "skin" ? "skins.id" : "icons.id";
  const inventory = type === "skin"
    ? { $push: { skins: { id, purchaseDate } } }
    : type === "champion"
      ? { $push: { champions: { id } } }
      : { $addToSet: { icons: { id } } };
  return {
    filter: {
      id: userId,
      [coin]: { $gte: price },
      [ownedField]: { $ne: id },
    },
    update: {
      ...inventory,
      $inc: { [coin]: -price },
    },
  };
}
