import assert from "node:assert/strict";
import test from "node:test";
import { debitUpdate, priceForCoin, quoteItem } from "./catalogPrices.js";

test("champion and skin prices come from the catalog, not from the caller", async () => {
  const ahri = await quoteItem("champion", "Ahri");
  assert.deepEqual(ahri, { rp: 790, be: 3150 });
  assert.equal(priceForCoin(ahri, "BE"), 3150);
  assert.equal(priceForCoin(ahri, "OE"), null);

  const skin = await quoteItem("skin", "518050");
  assert.equal(skin.rp, 1350);
  assert.equal(priceForCoin(skin, "BE"), null);
  assert.equal(await quoteItem("champion", "NoExiste"), null);
});

test("a debit only matches a user who can pay and does not already own the item", () => {
  const when = new Date("2026-01-01T00:00:00.000Z");
  const { filter, update } = debitUpdate({
    userId: "user-1",
    type: "skin",
    itemId: "518050",
    coin: "RP",
    price: 1350,
    purchaseDate: when,
  });
  assert.deepEqual(filter, {
    id: "user-1",
    RP: { $gte: 1350 },
    "skins.id": { $ne: "518050" },
  });
  assert.deepEqual(update.$inc, { RP: -1350 });
  assert.deepEqual(update.$push.skins, { id: "518050", purchaseDate: when });
});
