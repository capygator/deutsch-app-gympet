/**
 * Form und Pflege des Spielstands.
 *
 * Der Spielstand ist die einzige dauerhafte Datenquelle der App. Entsprechend
 * gilt: Das Schema ist streng, aber das Laden ist nachsichtig - ein kaputtes
 * Feld kostet nie den gesamten Fortschritt, wenn sich der Rest retten lässt.
 */

import { z } from "zod";
import { TOPIC_IDS, TOPICS, isSkillTag } from "@/content/topics";
import type { TopicId } from "@/content/topics";
import { DEFAULT_PALETTE, SLOTS, STARTING_EQUIPMENT, isItemId, isPaletteId } from "@/game/items";
import type { Slot } from "@/game/items";
import { addDays, dayKey } from "./mastery";
import { levelForXp } from "./xp";

export const SAVE_VERSION = 1;

/** Obergrenze der Lernhistorie, damit der localStorage nicht vollläuft. */
export const HISTORY_LIMIT = 5000;

/** Obergrenze der gespielten Runden. 200 Läufe sind Monate an Spielzeit. */
export const RUNS_LIMIT = 200;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const masteryEntrySchema = z.object({
  box: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  dueAt: z.string().regex(ISO_DAY),
  seen: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
});

const regionSchema = z.object({
  unlocked: z.boolean(),
  bossCleared: z.boolean(),
  /**
   * Abgeleitet: dieselbe Tatsache steht als Punktzahl in runs. Die Oberfläche
   * liest ausschließlich runs (siehe leaderboard.ts), damit es nur eine Quelle
   * gibt. Das Feld bleibt, weil Entfernen eine Schemaänderung wäre.
   */
  bestScore: z.number().min(0).max(1),
});

const historyEntrySchema = z.object({
  at: z.string().min(1),
  topicId: z.enum(TOPIC_IDS),
  skillTags: z.array(z.string()),
  correct: z.boolean(),
  ms: z.number().int().nonnegative(),
});

/** Eine gespielte Runde. Punkte sind die richtigen Antworten dieser Runde. */
const runSchema = z.object({
  at: z.string().min(1),
  topicId: z.enum(TOPIC_IDS),
  points: z.number().int().nonnegative(),
  total: z.number().int().positive(),
});

export const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  hero: z.object({
    name: z.string().min(1).max(20),
    /** XP sind führend; das Level wird daraus abgeleitet, nie gespeichert. */
    xp: z.number().int().nonnegative(),
    equipped: z.record(z.enum(SLOTS), z.string().refine(isItemId).nullable()),
    palette: z.string().refine(isPaletteId),
  }),
  inventory: z.array(z.string().refine(isItemId)),
  /** Exhaustiv: jede Region muss im Spielstand stehen. */
  regions: z.record(z.enum(TOPIC_IDS), regionSchema),
  /** Partiell: nur geübte Skill-Tags stehen hier. */
  mastery: z.record(z.string(), masteryEntrySchema),
  history: z.array(historyEntrySchema),
  /** Gespielte Runden für die Bestenliste, chronologisch. */
  runs: z.array(runSchema),
  streak: z.object({
    current: z.number().int().nonnegative(),
    lastPlayedDay: z.string().regex(ISO_DAY).nullable(),
  }),
  parentPin: z.string().regex(/^\d{4}$/).nullable(),
  /** Tag, an dem die Tagesquest zuletzt abgeholt wurde. */
  questClaimedDay: z.string().regex(ISO_DAY).nullable(),
  /**
   * Einstellungen des Kindes.
   *
   * Mit Standardwert statt pflichtig: Ein Spielstand aus einer Version vor
   * dieser Einstellung lädt dadurch direkt durch und gilt als "ok". Pflichtig
   * würde er den Reparaturpfad nehmen und der Oberfläche eine Beschädigung
   * melden, die es nicht gibt.
   */
  settings: z.object({ sound: z.boolean() }).default({ sound: true }),
});

export type Save = z.infer<typeof saveSchema>;
export type RegionState = z.infer<typeof regionSchema>;
export type HistoryEntry = z.infer<typeof historyEntrySchema>;
export type Run = z.infer<typeof runSchema>;

export const DEFAULT_HERO_NAME = "Held";

export function createNewSave(options: { heroName?: string } = {}): Save {
  const regions = {} as Record<TopicId, RegionState>;
  for (const topicId of TOPIC_IDS) {
    regions[topicId] = {
      unlocked: TOPICS[topicId].openFromStart,
      bossCleared: false,
      bestScore: 0,
    };
  }

  const inventory = SLOTS.map((slot) => STARTING_EQUIPMENT[slot]).filter(
    (id): id is string => id !== null
  );

  return {
    version: SAVE_VERSION,
    hero: {
      name: options.heroName ?? DEFAULT_HERO_NAME,
      xp: 0,
      equipped: { ...STARTING_EQUIPMENT },
      palette: DEFAULT_PALETTE,
    },
    inventory,
    regions,
    mastery: {},
    history: [],
    runs: [],
    streak: { current: 0, lastPlayedDay: null },
    parentPin: null,
    questClaimedDay: null,
    settings: { sound: true },
  };
}

/** Das Level ergibt sich immer aus den XP - nie aus einem gespeicherten Feld. */
export function heroLevel(save: Save): number {
  return levelForXp(save.hero.xp);
}

export type MigrationOutcome = "ok" | "repaired" | "fresh";

export type MigrationResult = {
  save: Save;
  outcome: MigrationOutcome;
};

export function migrateSave(raw: unknown): MigrationResult {
  if (!isRecord(raw)) return { save: createNewSave(), outcome: "fresh" };

  const direct = saveSchema.safeParse(raw);
  if (direct.success) return { save: direct.data, outcome: "ok" };

  // Ohne einen dieser Teile ist nichts zu retten - dann lieber ehrlich neu
  // anfangen als einen leeren Spielstand als "repariert" ausgeben.
  const hasSalvageablePart =
    isRecord(raw.hero) ||
    isRecord(raw.regions) ||
    isRecord(raw.mastery) ||
    Array.isArray(raw.history) ||
    Array.isArray(raw.runs);
  if (!hasSalvageablePart) return { save: createNewSave(), outcome: "fresh" };

  const repaired = saveSchema.safeParse(repair(raw));
  if (repaired.success) return { save: repaired.data, outcome: "repaired" };

  return { save: createNewSave(), outcome: "fresh" };
}

/**
 * Rettet so viel wie möglich aus einem Spielstand: fehlende Felder bekommen
 * den Standardwert, unbrauchbare Einträge fallen heraus. Was nicht zu retten
 * ist, fällt in migrateSave auf einen frischen Spielstand zurück.
 */
function repair(raw: Record<string, unknown>): Save {
  const fresh = createNewSave();
  const rawHero = isRecord(raw.hero) ? raw.hero : {};

  const name =
    typeof rawHero.name === "string" && rawHero.name.trim().length > 0
      ? rawHero.name.slice(0, 20)
      : fresh.hero.name;

  const xp =
    typeof rawHero.xp === "number" && Number.isFinite(rawHero.xp) && rawHero.xp >= 0
      ? Math.floor(rawHero.xp)
      : 0;

  const rawEquipped = isRecord(rawHero.equipped) ? rawHero.equipped : {};
  const equipped = {} as Record<Slot, string | null>;
  for (const slot of SLOTS) {
    const candidate = rawEquipped[slot];
    equipped[slot] =
      typeof candidate === "string" && isItemId(candidate) ? candidate : fresh.hero.equipped[slot];
  }

  const palette =
    typeof rawHero.palette === "string" && isPaletteId(rawHero.palette)
      ? rawHero.palette
      : fresh.hero.palette;

  const inventory = Array.isArray(raw.inventory)
    ? [...new Set(raw.inventory.filter((id): id is string => typeof id === "string" && isItemId(id)))]
    : fresh.inventory;

  const rawRegions = isRecord(raw.regions) ? raw.regions : {};
  const regions = {} as Record<TopicId, RegionState>;
  for (const topicId of TOPIC_IDS) {
    const parsed = regionSchema.safeParse(rawRegions[topicId]);
    regions[topicId] = parsed.success ? parsed.data : fresh.regions[topicId];
  }

  const rawMastery = isRecord(raw.mastery) ? raw.mastery : {};
  const mastery: Save["mastery"] = {};
  for (const [tag, entry] of Object.entries(rawMastery)) {
    if (!isSkillTag(tag)) continue;
    const parsed = masteryEntrySchema.safeParse(entry);
    if (parsed.success) mastery[tag] = parsed.data;
  }

  const history = Array.isArray(raw.history)
    ? raw.history
        .map((entry) => historyEntrySchema.safeParse(entry))
        .flatMap((parsed) => (parsed.success ? [parsed.data] : []))
        .slice(-HISTORY_LIMIT)
    : [];

  const runs = Array.isArray(raw.runs)
    ? raw.runs
        .map((entry) => runSchema.safeParse(entry))
        .flatMap((parsed) => (parsed.success ? [parsed.data] : []))
        .slice(-RUNS_LIMIT)
    : [];

  const streakParsed = saveSchema.shape.streak.safeParse(raw.streak);
  const pinParsed = saveSchema.shape.parentPin.safeParse(raw.parentPin);
  const questTag = saveSchema.shape.questClaimedDay.safeParse(raw.questClaimedDay);
  const settings = saveSchema.shape.settings.safeParse(raw.settings);

  return {
    version: SAVE_VERSION,
    hero: { name, xp, equipped, palette },
    inventory,
    regions,
    mastery,
    history,
    runs,
    streak: streakParsed.success ? streakParsed.data : fresh.streak,
    parentPin: pinParsed.success ? pinParsed.data : null,
    questClaimedDay: questTag.success ? questTag.data : null,
    settings: settings.success ? settings.data : fresh.settings,
  };
}

/** Haengt einen Historieneintrag an und hält die Ringgröße ein. */
export function appendHistory(save: Save, entry: HistoryEntry): Save {
  const history = [...save.history, entry];
  return {
    ...save,
    history: history.length > HISTORY_LIMIT ? history.slice(-HISTORY_LIMIT) : history,
  };
}

/** Hängt eine gespielte Runde an und hält die Ringgröße ein. */
export function appendRun(save: Save, run: Run): Save {
  const runs = [...save.runs, run];
  return { ...save, runs: runs.length > RUNS_LIMIT ? runs.slice(-RUNS_LIMIT) : runs };
}

/**
 * Schreibt die Tagesserie fort. Der Vergleich läuft über Datumsarithmetik,
 * damit Monats- und Jahresgrenzen die Serie nicht abreissen.
 */
export function recordStreak(save: Save, now: Date = new Date()): Save {
  const today = dayKey(now);
  const { lastPlayedDay, current } = save.streak;

  if (lastPlayedDay === today) return save;

  const continued = lastPlayedDay !== null && lastPlayedDay === dayKey(addDays(now, -1));

  return {
    ...save,
    streak: { current: continued ? current + 1 : 1, lastPlayedDay: today },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
