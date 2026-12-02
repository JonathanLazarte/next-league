import { database } from "../db.js";
import { debitUpdate, priceForCoin, quoteItem } from "./catalogPrices.js";

const usersCollection = database.collection("users");

async function buy({ userId, type, itemId, coin }) {
  const quote = await quoteItem(type, itemId);
  if (!quote) return { success: false, status: 404, error: "El artículo no está en el catálogo" };
  const price = priceForCoin(quote, coin);
  if (!price) return { success: false, status: 400, error: "Ese artículo no se vende en esa moneda" };

  const purchaseDate = new Date();
  const { filter, update } = debitUpdate({ userId, type, itemId, coin, price, purchaseDate });
  const updated = await usersCollection.findOneAndUpdate(filter, update, {
    returnDocument: "after",
    projection: { BE: 1, RP: 1, _id: 0 },
  });
  if (updated) {
    return {
      success: true,
      data: {
        id: String(itemId),
        ...(type === "skin" ? { purchaseDate } : {}),
        coin,
        price,
        BE: updated.BE,
        RP: updated.RP,
      },
    };
  }

  const user = await usersCollection.findOne(
    { id: userId },
    { projection: { champions: 1, skins: 1, icons: 1, BE: 1, RP: 1, _id: 0 } },
  );
  if (!user) return { success: false, status: 404, error: "Usuario no encontrado" };
  const owned = type === "champion" ? user.champions : type === "skin" ? user.skins : user.icons;
  const already = Array.isArray(owned) && owned.some((item) => String(item?.id) === String(itemId));
  if (already) return { success: false, status: 409, error: "Ya tienes este artículo" };
  return { success: false, status: 400, error: "Saldo insuficiente" };
}

export class storeModel {
  static buySkin({ userId, skinId, coin }) {
    return buy({ userId, type: "skin", itemId: skinId, coin });
  }

  static buyChampion({ userId, championId, coin }) {
    return buy({ userId, type: "champion", itemId: championId, coin });
  }

  static buyIcon({ userId, iconId, coin }) {
    return buy({ userId, type: "icon", itemId: iconId, coin });
  }
}
