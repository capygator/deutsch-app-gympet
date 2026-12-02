/**
 * Tagesquest: drei Aufgaben am Tag.
 *
 * Bewusst niedrig angesetzt. Die Quest soll an Tagen, an denen wenig geht,
 * trotzdem erreichbar sein - drei Aufgaben sind in zwei Minuten erledigt.
 * Verpassen kostet nichts: Es gibt keinen Abzug, nur die Belohnung entfällt.
 *
 * Der Fortschritt wird aus der Lernhistorie abgeleitet, nicht mitgezählt. So
 * gibt es keinen zweiten Zähler, der mit der Wahrheit auseinanderlaufen kann;
 * gespeichert wird nur, an welchem Tag zuletzt abgeholt wurde.
 */

import { rollLoot } from "@/game/rewards";
import type { Item } from "@/game/items";
import type { LootResult } from "@/game/rewards";
import { grantXp } from "./actions";
import { dayKey } from "./mastery";
import type { Save } from "./save";

/** Aufgaben, die den Tag erfüllen. */
export const DAILY_QUEST_GOAL = 3;

/** Bonus-XP beim Abholen, zusätzlich zur Truhe. */
export const DAILY_QUEST_XP = 40;

export type DailyQuestState = "offen" | "abholbar" | "erledigt";

/** Heute gelöste Aufgaben, gedeckelt beim Tagesziel. */
export function dailyProgress(save: Save, now: Date = new Date()): number {
  const heute = dayKey(now);
  let gezaehlt = 0;

  for (const eintrag of save.history) {
    const zeitpunkt = new Date(eintrag.at);
    if (Number.isNaN(zeitpunkt.getTime())) continue;
    if (dayKey(zeitpunkt) === heute) gezaehlt += 1;
    if (gezaehlt >= DAILY_QUEST_GOAL) return DAILY_QUEST_GOAL;
  }

  return gezaehlt;
}

export function dailyQuestState(save: Save, now: Date = new Date()): DailyQuestState {
  if (save.questClaimedDay === dayKey(now)) return "erledigt";
  return dailyProgress(save, now) >= DAILY_QUEST_GOAL ? "abholbar" : "offen";
}

export type DailyQuestEffect = {
  claimed: boolean;
  xpBonus: number;
  loot: LootResult | null;
  /** Was der Bonus-XP an Levelaufstiegen ausgelöst hat. */
  unlocked: Item[];
};

export type ClaimOptions = {
  now: Date;
  random: () => number;
};

/** Holt die Tagesquest ab. Mehrfaches Abholen am selben Tag ändert nichts. */
export function claimDailyQuest(
  save: Save,
  options: ClaimOptions
): { save: Save; effect: DailyQuestEffect } {
  const { now, random } = options;

  if (dailyQuestState(save, now) !== "abholbar") {
    return { save, effect: { claimed: false, xpBonus: 0, loot: null, unlocked: [] } };
  }

  const loot = rollLoot(save, { random });

  let next: Save = { ...save, questClaimedDay: dayKey(now) };

  if (loot.item) {
    next = { ...next, inventory: [...new Set([...next.inventory, loot.item.id])] };
  }

  const gutschrift = grantXp(next, DAILY_QUEST_XP + loot.xpBonus);

  return {
    save: gutschrift.save,
    effect: {
      claimed: true,
      xpBonus: DAILY_QUEST_XP,
      loot,
      unlocked: gutschrift.unlocked,
    },
  };
}
