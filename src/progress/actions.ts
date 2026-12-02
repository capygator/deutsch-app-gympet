/**
 * Zustandsübergänge des Spielstands.
 *
 * Alle Funktionen hier sind rein: Zeitpunkt und Zufall kommen als Parameter
 * herein, nie aus Date.now() oder Math.random(). Nur so bleiben Progression
 * und Belohnungslogik testbar.
 */

import type { Exercise } from "@/content/schema";
import { nextTopicId } from "@/content/topics";
import type { TopicId } from "@/content/topics";
import { itemById, isPaletteId } from "@/game/items";
import type { Item, PaletteId, Slot } from "@/game/items";
import { unlocksBetween } from "@/game/items";
import { recordAnswer } from "./mastery";
import { appendHistory, heroLevel, recordStreak } from "./save";
import type { Save } from "./save";
import { addXp, xpForAnswer } from "./xp";

export type AnswerInput = {
  exercise: Exercise;
  correct: boolean;
  /** Richtige Antworten in Folge, die aktuelle eingeschlossen. */
  comboStreak: number;
  /** Bearbeitungsdauer in Millisekunden, für die Elternansicht. */
  ms: number;
  now: Date;
};

export type AnswerEffect = {
  xpGained: number;
  levelsGained: number;
  newLevel: number;
  /** Items, die dieser Levelaufstieg freigeschaltet hat. */
  unlocked: Item[];
};

export function applyAnswer(save: Save, input: AnswerInput): { save: Save; effect: AnswerEffect } {
  const { exercise, correct, comboStreak, ms, now } = input;

  const levelBefore = heroLevel(save);
  const xpGained = correct ? xpForAnswer(comboStreak) : 0;
  const gain = addXp({ level: levelBefore, xp: save.hero.xp }, xpGained);
  const unlocked = unlocksBetween(levelBefore, gain.level);

  let next: Save = {
    ...save,
    hero: { ...save.hero, xp: gain.xp },
    mastery: recordAnswer(save.mastery, exercise.skillTags, correct, now),
  };

  if (unlocked.length > 0) {
    next = {
      ...next,
      inventory: [...new Set([...next.inventory, ...unlocked.map((item) => item.id)])],
      hero: { ...next.hero, equipped: autoEquip(next.hero.equipped, unlocked) },
    };
  }

  next = appendHistory(next, {
    at: now.toISOString(),
    topicId: exercise.topicId,
    skillTags: [...exercise.skillTags],
    correct,
    ms: Math.max(0, Math.round(ms)),
  });

  next = recordStreak(next, now);

  return {
    save: next,
    effect: {
      xpGained,
      levelsGained: gain.levelsGained,
      newLevel: gain.level,
      unlocked,
    },
  };
}

/**
 * Frisch freigeschaltete Items wandern sofort an den Avatar, damit der
 * Fortschritt sichtbar wird: in einen leeren Slot immer, bei Rüstung nur,
 * wenn die Stufe höher ist als die getragene.
 */
function autoEquip(
  equipped: Record<Slot, string | null>,
  unlocked: readonly Item[]
): Record<Slot, string | null> {
  const next = { ...equipped };

  for (const item of unlocked) {
    const currentId = next[item.slot];

    if (currentId === null) {
      next[item.slot] = item.id;
      continue;
    }

    if (item.armorTier !== undefined) {
      const currentTier = itemById(currentId)?.armorTier ?? 0;
      if (item.armorTier > currentTier) next[item.slot] = item.id;
    }
  }

  return next;
}

/** Legt ein Item an oder ab. Fremde oder unpassende Items werden ignoriert. */
export function equipItem(save: Save, slot: Slot, itemId: string | null): Save {
  if (itemId === null) {
    return { ...save, hero: { ...save.hero, equipped: { ...save.hero.equipped, [slot]: null } } };
  }

  const item = itemById(itemId);
  if (!item || item.slot !== slot || !save.inventory.includes(itemId)) return save;

  return { ...save, hero: { ...save.hero, equipped: { ...save.hero.equipped, [slot]: itemId } } };
}

export function setPalette(save: Save, paletteId: string): Save {
  if (!isPaletteId(paletteId)) return save;
  return { ...save, hero: { ...save.hero, palette: paletteId as PaletteId } };
}

export function setHeroName(save: Save, name: string): Save {
  const trimmed = name.trim().slice(0, 20);
  if (trimmed.length === 0) return save;
  return { ...save, hero: { ...save.hero, name: trimmed } };
}

export type RoundResult = {
  topicId: TopicId;
  /** Richtige Antworten der Runde. */
  correct: number;
  /** Aufgaben der Runde. */
  total: number;
};

export type RoundEffect = {
  /** Runde ohne einen einzigen Fehler. */
  perfect: boolean;
  /** Region, die diese Runde geöffnet hat, sonst null. */
  unlockedTopicId: TopicId | null;
  /** Bestes Ergebnis dieser Region nach der Runde, 0 bis 1. */
  bestScore: number;
};

/**
 * Schließt eine Runde ab.
 *
 * Eine fehlerfreie Runde öffnet die nächste Region. Das ist bewusst eine harte
 * Schwelle: Die Freischaltung soll sich verdient anfühlen, und weil jede Region
 * ihre Aufgaben mischt, ist eine saubere Runde ein echter Beleg dafür, dass der
 * Stoff sitzt. Der Boss-Kampf (Phase 2) kommt später als zweiter Weg dazu.
 */
export function completeRound(save: Save, result: RoundResult): { save: Save; effect: RoundEffect } {
  const { topicId, correct, total } = result;
  const region = save.regions[topicId];

  if (total <= 0) {
    return {
      save,
      effect: { perfect: false, unlockedTopicId: null, bestScore: region.bestScore },
    };
  }

  const score = Math.min(1, Math.max(0, correct / total));
  const bestScore = Math.max(region.bestScore, score);
  const perfect = correct >= total;

  const regions = {
    ...save.regions,
    [topicId]: { ...region, bestScore },
  };

  let unlockedTopicId: TopicId | null = null;

  if (perfect) {
    const next = nextTopicId(topicId);
    if (next && !save.regions[next].unlocked) {
      unlockedTopicId = next;
      regions[next] = { ...save.regions[next], unlocked: true };
    }
  }

  return {
    save: { ...save, regions },
    effect: { perfect, unlockedTopicId, bestScore },
  };
}
