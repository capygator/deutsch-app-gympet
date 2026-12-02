import { describe, expect, it } from "vitest";
import { MAX_LEVEL } from "@/progress/xp";
import {
  ITEMS,
  SLOTS,
  STARTING_EQUIPMENT,
  isItemId,
  itemById,
  unlocksBetween,
  unlocksForLevel,
} from "./items";

describe("Item-Katalog", () => {
  it("hat eindeutige IDs", () => {
    const ids = ITEMS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("benutzt nur bekannte Slots", () => {
    for (const item of ITEMS) {
      expect(SLOTS).toContain(item.slot);
    }
  });

  it("schaltet nichts jenseits des erreichbaren Levels frei", () => {
    for (const item of ITEMS) {
      if (item.unlockLevel === undefined) continue;
      expect(item.unlockLevel).toBeGreaterThanOrEqual(1);
      expect(item.unlockLevel).toBeLessThanOrEqual(MAX_LEVEL);
    }
  });

  it("vergibt die Ruestungsstufen lücken- und doppellos aufsteigend", () => {
    const tiers = ITEMS.filter((item) => item.armorTier !== undefined).sort(
      (a, b) => (a.unlockLevel ?? 0) - (b.unlockLevel ?? 0)
    );
    expect(tiers.map((item) => item.armorTier)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("belohnt die erste Sitzung mit mindestens einer Freischaltung", () => {
    // Level 5 ist laut Kalibrierung in der ersten Sitzung erreichbar.
    expect(unlocksBetween(1, 5).length).toBeGreaterThanOrEqual(1);
  });

  it("verweist mit der Startausrüstung nur auf existierende Items", () => {
    for (const slot of SLOTS) {
      const id = STARTING_EQUIPMENT[slot];
      if (id === null) continue;
      expect(isItemId(id)).toBe(true);
      expect(itemById(id)?.slot).toBe(slot);
    }
  });
});

describe("unlocksForLevel und unlocksBetween", () => {
  it("liefert genau die Items des Levels", () => {
    expect(unlocksForLevel(3).map((item) => item.id)).toEqual(["waffe-holzschwert"]);
  });

  it("deckt einen Sprung über mehrere Level ab", () => {
    expect(unlocksBetween(2, 6).map((item) => item.id)).toEqual([
      "waffe-holzschwert",
      "helm-lederkappe",
      "ruestung-leder",
    ]);
  });

  it("liefert ohne Levelaufstieg nichts", () => {
    expect(unlocksBetween(7, 7)).toEqual([]);
  });
});
