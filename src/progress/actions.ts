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
import { rollLoot } from "@/game/rewards";
import type { LootResult } from "@/game/rewards";
import type { Item, PaletteId, Slot } from "@/game/items";
import { unlocksBetween } from "@/game/items";
import { recordAnswer } from "./mastery";
import { personalBest, roundsPlayed } from "./leaderboard";
import { appendHistory, appendRun, heroLevel, recordStreak } from "./save";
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

/**
 * Schreibt eine XP-Gutschrift gut, die nicht aus einer Antwort stammt
 * (Trostpreis einer Truhe, Tagesquest).
 *
 * Wichtig ist der Levelaufstieg: Ohne ihn fehlte plötzlich eine Rüstungsstufe,
 * weil die XP zwar da wären, die Freischaltung aber nie ausgelöst würde.
 */
export function grantXp(save: Save, amount: number): { save: Save; unlocked: Item[] } {
  if (!Number.isFinite(amount) || amount <= 0) return { save, unlocked: [] };

  const vorher = heroLevel(save);
  const gain = addXp({ level: vorher, xp: save.hero.xp }, amount);
  const unlocked = unlocksBetween(vorher, gain.level);

  return {
    save: {
      ...save,
      hero: {
        ...save.hero,
        xp: gain.xp,
        equipped:
          unlocked.length > 0 ? autoEquip(save.hero.equipped, unlocked) : save.hero.equipped,
      },
      inventory: [...new Set([...save.inventory, ...unlocked.map((item) => item.id)])],
    },
    unlocked,
  };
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

const PIN_MUSTER = /^\d{4}$/;

/**
 * PIN der Elternansicht setzen oder ändern.
 *
 * Das ist ausdrücklich **keine** Sicherheitsmaßnahme – der Spielstand liegt
 * unverschlüsselt im Browser. Die PIN hält einen 12-Jährigen davon ab, mal eben
 * den Fortschritt zurückzusetzen, mehr nicht.
 */
export function setParentPin(save: Save, pin: string): Save {
  if (!PIN_MUSTER.test(pin)) return save;
  return { ...save, parentPin: pin };
}

export function hasParentPin(save: Save): boolean {
  return save.parentPin !== null;
}

export function checkParentPin(save: Save, pin: string): boolean {
  return save.parentPin !== null && save.parentPin === pin;
}

/**
 * Schaltet die Klänge um.
 *
 * Eine eigene Aktion statt eines Flags in der Oberfläche: Die Einstellung
 * gehört in den Spielstand, sonst ist sie beim nächsten Laden wieder an - und
 * ein Kind, das den Ton abschaltet, meint das in der Regel dauerhaft.
 */
export function toggleSound(save: Save): Save {
  return { ...save, settings: { ...save.settings, sound: !save.settings.sound } };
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
  /** Richtige Antworten der Runde - zugleich die Punkte. */
  correct: number;
  /** Aufgaben der Runde. */
  total: number;
  now: Date;
  /** Zufall für die Truhe. Kommt von außen, damit der Reducer rein bleibt. */
  random: () => number;
};

export type RoundEffect = {
  /** Schwelle erreicht: Die nächste Region geht auf. */
  cleared: boolean;
  /** Kein einziger Fehler. Nur fürs Lob, nicht für die Freischaltung. */
  perfect: boolean;
  /** Punkte dieser Runde. */
  points: number;
  /** Neue persönliche Bestleistung dieser Region. */
  isRecord: boolean;
  /** Region, die diese Runde geöffnet hat, sonst null. */
  unlockedTopicId: TopicId | null;
  /** Bestes Ergebnis dieser Region nach der Runde, 0 bis 1. */
  bestScore: number;
  /** Inhalt der Truhe am Rundenende; null bei einer leeren Runde. */
  loot: LootResult | null;
};

/**
 * Anteil richtiger Antworten, ab dem die nächste Region aufgeht: 6 von 8.
 *
 * Als Anteil und nicht als absolute 6, damit die Regel auch dann noch stimmt,
 * wenn die Rundenlänge einmal geändert wird.
 */
export const UNLOCK_SCORE = 0.75;

/** Punkte, die eine Runde dieser Länge für die nächste Region braucht. */
export function pointsToClear(total: number): number {
  return Math.ceil(UNLOCK_SCORE * total);
}

/**
 * Schließt eine Runde ab.
 *
 * Jede richtige Antwort ist ein Punkt. Ab UNLOCK_SCORE öffnet die Runde die
 * nächste Region; eine fehlerfreie Runde wird zusätzlich als solche gemeldet,
 * schaltet aber nichts darüber hinaus frei. Der Boss-Kampf (Phase 2) kommt
 * später als zweiter Weg dazu und ersetzt diese Regel nicht.
 */
export function completeRound(save: Save, result: RoundResult): { save: Save; effect: RoundEffect } {
  const { topicId, correct, total, now } = result;
  const region = save.regions[topicId];

  if (total <= 0) {
    return {
      save,
      effect: {
        cleared: false,
        perfect: false,
        points: 0,
        isRecord: false,
        unlockedTopicId: null,
        bestScore: region.bestScore,
        loot: null,
      },
    };
  }

  const points = Math.min(Math.max(Math.floor(correct), 0), total);
  const score = points / total;
  const cleared = score >= UNLOCK_SCORE;
  const perfect = points >= total;

  // Vor dem Anhängen des Laufs vergleichen - und der allererste Lauf einer
  // Region zählt nie als Rekord, sonst wären 3 von 8 ein gefeierter "Rekord".
  const isRecord = roundsPlayed(save, topicId) > 0 && points > personalBest(save, topicId);

  const regions = {
    ...save.regions,
    [topicId]: { ...region, bestScore: Math.max(region.bestScore, score) },
  };

  let unlockedTopicId: TopicId | null = null;

  if (cleared) {
    const next = nextTopicId(topicId);
    if (next && !save.regions[next].unlocked) {
      unlockedTopicId = next;
      regions[next] = { ...save.regions[next], unlocked: true };
    }
  }

  let next: Save = { ...save, regions };

  // Jede beendete Runde öffnet eine Truhe - auch eine verlorene. Beute ist
  // rein kosmetisch, deshalb darf sie nicht an Leistung geknüpft sein; sonst
  // bekäme ausgerechnet das Kind nichts, das gerade übt.
  const loot = rollLoot(next, { random: result.random });

  if (loot.item) {
    next = {
      ...next,
      inventory: [...new Set([...next.inventory, loot.item.id])],
      hero: { ...next.hero, equipped: autoEquip(next.hero.equipped, [loot.item]) },
    };
  } else if (loot.xpBonus > 0) {
    next = grantXp(next, loot.xpBonus).save;
  }

  const withRun = appendRun(next, {
    at: now.toISOString(),
    topicId,
    points,
    total,
  });

  return {
    save: withRun,
    effect: {
      cleared,
      perfect,
      points,
      isRecord,
      unlockedTopicId,
      bestScore: regions[topicId].bestScore,
      loot,
    },
  };
}
