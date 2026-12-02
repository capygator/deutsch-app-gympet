/**
 * Boss-Kampf einer Region.
 *
 * Der Boss ist bewusst **kein** Tor: Die nächste Region öffnet schon eine
 * normale Runde ab UNLOCK_SCORE. Der Boss ist der freiwillige Härtetest für
 * alle, die mehr wollen - und das Einzige, was garantiert episch belohnt.
 *
 * Verlieren kostet nichts. Die Antworten des Versuchs sind über applyAnswer
 * bereits in Lernstand und XP eingeflossen; hier wird nur noch entschieden,
 * ob der Kampf als gemeistert gilt.
 */

import { exercisesForTopic } from "@/engine/exerciseBank";
import type { TopicId } from "@/content/topics";
import { rollLoot } from "@/game/rewards";
import type { LootResult } from "@/game/rewards";
import { pointsToClear } from "./actions";
import { personalBest } from "./leaderboard";
import type { Save } from "./save";

/** Aufgaben im Boss-Kampf. Deutlich mehr als eine Runde. */
export const BOSS_SIZE = 12;

/** Leben. Der dritte Fehler beendet den Kampf. */
export const BOSS_LIVES = 3;

/** Rundenlänge, an der die Zugangsschwelle zum Boss gemessen wird. */
const REFERENZ_RUNDE = 8;

/**
 * Der Boss erscheint erst, wenn die Region schon einmal sauber gelaufen ist.
 * Ein Boss als allererste Begegnung wäre nur Frust.
 */
export function bossAvailable(save: Save, topicId: TopicId): boolean {
  if (exercisesForTopic(topicId).length === 0) return false;
  return personalBest(save, topicId) >= pointsToClear(REFERENZ_RUNDE);
}

export type BossResult = {
  topicId: TopicId;
  /** Fehler im Kampf. Ab BOSS_LIVES ist er verloren. */
  mistakes: number;
  /** Beantwortete Aufgaben. Wer abbricht, hat nicht bestanden. */
  answered: number;
  now: Date;
  random: () => number;
};

export type BossEffect = {
  passed: boolean;
  /** Garantiert episch - aber nur bei Sieg. */
  loot: LootResult | null;
  /** War es der erste Sieg über diesen Boss? */
  firstClear: boolean;
};

export function completeBoss(save: Save, result: BossResult): { save: Save; effect: BossEffect } {
  const { topicId, mistakes, answered, random } = result;

  const passed = mistakes < BOSS_LIVES && answered >= BOSS_SIZE;

  if (!passed) {
    return { save, effect: { passed: false, loot: null, firstClear: false } };
  }

  const firstClear = !save.regions[topicId].bossCleared;
  const loot = rollLoot(save, { random, guaranteed: "episch" });

  let next: Save = {
    ...save,
    regions: {
      ...save.regions,
      [topicId]: { ...save.regions[topicId], bossCleared: true },
    },
  };

  if (loot.item) {
    next = { ...next, inventory: [...new Set([...next.inventory, loot.item.id])] };
  } else if (loot.xpBonus > 0) {
    next = { ...next, hero: { ...next.hero, xp: next.hero.xp + loot.xpBonus } };
  }

  return { save: next, effect: { passed: true, loot, firstClear } };
}
