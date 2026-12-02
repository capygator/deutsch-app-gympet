import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/engine/random";
import { createNewSave } from "@/progress/save";
import { LOOT_ITEMS } from "./items";
import { LEERE_TRUHE_XP, RARITY_WEIGHTS, rollLoot } from "./rewards";

function saveMit(inventory: string[]) {
  return { ...createNewSave(), inventory };
}

const alleBeuteIds = LOOT_ITEMS.map((item) => item.id);

describe("Raritätsverteilung", () => {
  it("summiert sich auf 1", () => {
    const summe = Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(summe).toBeCloseTo(1);
  });

  it("macht Seltenes seltener als Häufiges", () => {
    expect(RARITY_WEIGHTS.haeufig).toBeGreaterThan(RARITY_WEIGHTS.selten);
    expect(RARITY_WEIGHTS.selten).toBeGreaterThan(RARITY_WEIGHTS.episch);
    expect(RARITY_WEIGHTS.episch).toBeGreaterThan(RARITY_WEIGHTS.legendaer);
  });
});

describe("rollLoot", () => {
  it("liefert ein Item, das noch nicht im Inventar ist", () => {
    const fund = rollLoot(saveMit([]), { random: mulberry32(1) });
    expect(fund.item).not.toBeNull();
    expect(alleBeuteIds).toContain(fund.item?.id);
  });

  it("zieht nie ein Item, das schon im Inventar liegt", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const besitz = alleBeuteIds.slice(0, alleBeuteIds.length - 1);
      const fund = rollLoot(saveMit(besitz), { random: mulberry32(seed) });
      expect(besitz).not.toContain(fund.item?.id);
    }
  });

  it("zieht nie eine Rüstungsstufe, die über Level kommt", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const fund = rollLoot(saveMit([]), { random: mulberry32(seed) });
      expect(fund.item?.slot).not.toBe("ruestung");
    }
  });

  it("ist bei gleichem Seed reproduzierbar", () => {
    const a = rollLoot(saveMit([]), { random: mulberry32(42) });
    const b = rollLoot(saveMit([]), { random: mulberry32(42) });
    expect(a.item?.id).toBe(b.item?.id);
  });

  it("gibt bei garantierter Rarität auch genau diese", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const fund = rollLoot(saveMit([]), { random: mulberry32(seed), guaranteed: "episch" });
      expect(fund.item?.rarity).toBe("episch");
    }
  });

  it("weicht auf eine niedrigere Stufe aus, wenn die garantierte leer ist", () => {
    const alleEpischen = LOOT_ITEMS.filter((i) => i.rarity === "episch").map((i) => i.id);
    const fund = rollLoot(saveMit(alleEpischen), { random: mulberry32(3), guaranteed: "episch" });

    expect(fund.item).not.toBeNull();
    expect(fund.item?.rarity).not.toBe("episch");
    expect(alleEpischen).not.toContain(fund.item?.id);
  });

  it("gibt XP statt einer leeren Truhe, wenn alles gefunden ist", () => {
    const fund = rollLoot(saveMit(alleBeuteIds), { random: mulberry32(7) });
    expect(fund.item).toBeNull();
    expect(fund.xpBonus).toBe(LEERE_TRUHE_XP);
  });

  it("findet über viele Truhen hinweg jede Rarität", () => {
    const gezogen = new Set<string>();
    for (let seed = 1; seed <= 400; seed += 1) {
      const fund = rollLoot(saveMit([]), { random: mulberry32(seed) });
      if (fund.item) gezogen.add(fund.item.rarity);
    }
    expect([...gezogen].sort()).toEqual(["episch", "haeufig", "legendaer", "selten"]);
  });

  it("findet Häufiges deutlich öfter als Legendäres", () => {
    let haeufig = 0;
    let legendaer = 0;
    for (let seed = 1; seed <= 600; seed += 1) {
      const fund = rollLoot(saveMit([]), { random: mulberry32(seed) });
      if (fund.item?.rarity === "haeufig") haeufig += 1;
      if (fund.item?.rarity === "legendaer") legendaer += 1;
    }
    expect(haeufig).toBeGreaterThan(legendaer * 3);
  });
});
