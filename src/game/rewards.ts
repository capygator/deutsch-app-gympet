/**
 * Truhen und ihre Beute.
 *
 * Reine Funktion: Der Zufall kommt als Parameter herein, damit ein Testfall
 * dieselbe Truhe zweimal öffnen kann. Beute ist ausschließlich kosmetisch und
 * nie käuflich - es gibt kein Geld in diesem Spiel.
 */

import { LOOT_ITEMS, RARITIES } from "./items";
import type { Item, Rarity } from "./items";
import type { Save } from "@/progress/save";

/** Wahrscheinlichkeit je Stufe. Summiert sich auf 1. */
export const RARITY_WEIGHTS: Readonly<Record<Rarity, number>> = {
  haeufig: 0.6,
  selten: 0.25,
  episch: 0.12,
  legendaer: 0.03,
};

/** Trostpreis, wenn wirklich alles gefunden ist. */
export const LEERE_TRUHE_XP = 25;

export type LootResult = {
  /** Gefundenes Item, oder null wenn nichts mehr zu finden war. */
  item: Item | null;
  /** Stufe des Fundes; null bei leerer Truhe. */
  rarity: Rarity | null;
  /** XP statt eines Items. 0, wenn es ein Item gab. */
  xpBonus: number;
};

export type LootOptions = {
  random: () => number;
  /** Mindeststufe, z.B. beim Boss. Ist sie leer, wird abgestiegen. */
  guaranteed?: Rarity;
};

function wuerfleRaritaet(random: () => number): Rarity {
  const wurf = random();
  let schwelle = 0;
  for (const rarity of RARITIES) {
    schwelle += RARITY_WEIGHTS[rarity];
    if (wurf < schwelle) return rarity;
  }
  return "haeufig";
}

/**
 * Öffnet eine Truhe.
 *
 * Gezogen wird nur aus dem, was noch fehlt - eine Truhe wiederholt nie ein
 * Fundstück. Ist die gewürfelte Stufe erschöpft, wird stufenweise abgestiegen;
 * erst wenn gar nichts mehr übrig ist, gibt es XP statt eines Items.
 */
export function rollLoot(save: Save, options: LootOptions): LootResult {
  const { random, guaranteed } = options;

  const fehlt = LOOT_ITEMS.filter((item) => !save.inventory.includes(item.id));
  if (fehlt.length === 0) {
    return { item: null, rarity: null, xpBonus: LEERE_TRUHE_XP };
  }

  const gewuerfelt = guaranteed ?? wuerfleRaritaet(random);

  // Von der gewürfelten Stufe abwärts suchen, dann aufwärts - Hauptsache, die
  // Truhe bleibt nicht leer, solange es noch etwas zu finden gibt.
  const index = RARITIES.indexOf(gewuerfelt);
  const reihenfolge: Rarity[] = [
    ...RARITIES.slice(0, index + 1).reverse(),
    ...RARITIES.slice(index + 1),
  ];

  for (const rarity of reihenfolge) {
    const pool = fehlt.filter((item) => item.rarity === rarity);
    if (pool.length === 0) continue;
    const item = pool[Math.floor(random() * pool.length)] ?? pool[0]!;
    return { item, rarity: item.rarity, xpBonus: 0 };
  }

  return { item: null, rarity: null, xpBonus: LEERE_TRUHE_XP };
}
