/**
 * Leitner-Boxen pro Skill-Tag.
 *
 * Fortschritt wird auf Skill-Tags geführt, nicht auf Aufgaben-IDs: So bleibt
 * er erhalten, wenn später neue Aufgaben zu einem bekannten Tag dazukommen.
 */

import { isSkillTag } from "@/content/topics";

export const MAX_BOX = 5;

/** Wiedervorlage-Intervall in Tagen, Index 0 entspricht Box 1. */
export const BOX_INTERVAL_DAYS: readonly number[] = [1, 2, 4, 8, 16];

export type Box = 1 | 2 | 3 | 4 | 5;

export type MasteryEntry = {
  box: Box;
  /** Tag der Wiedervorlage als lokales ISO-Datum, z.B. "2026-01-12". */
  dueAt: string;
  seen: number;
  correct: number;
};

export type MasteryMap = Record<string, MasteryEntry>;

/** Lokales ISO-Datum. Absichtlich nicht toISOString: das wäre UTC. */
export function dayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function clampBox(box: number): Box {
  return Math.min(Math.max(box, 1), MAX_BOX) as Box;
}

/**
 * Schreibt eine Antwort fort. Unbekannte Tags werden ignoriert, damit ein
 * Tippfehler in einer Aufgabe keine Karteileiche im Spielstand anlegt.
 */
export function recordAnswer(
  mastery: MasteryMap,
  skillTags: readonly string[],
  correct: boolean,
  now: Date = new Date()
): MasteryMap {
  const next: MasteryMap = { ...mastery };

  for (const tag of skillTags) {
    if (!isSkillTag(tag)) continue;

    const previous = next[tag];
    // Ein neuer Tag steht in Box 1; eine richtige Antwort schiebt ihn hoch.
    const box = clampBox(correct ? (previous?.box ?? 1) + 1 : 1);
    const interval = BOX_INTERVAL_DAYS[box - 1] ?? 1;

    next[tag] = {
      box,
      dueAt: dayKey(addDays(now, interval)),
      seen: (previous?.seen ?? 0) + 1,
      correct: (previous?.correct ?? 0) + (correct ? 1 : 0),
    };
  }

  return next;
}

export function isDue(entry: MasteryEntry, now: Date = new Date()): boolean {
  return entry.dueAt <= dayKey(now);
}

/** Faellige Tags aus der angegebenen Auswahl, in der Reihenfolge der Auswahl. */
export function dueTags(
  mastery: MasteryMap,
  candidates: readonly string[],
  now: Date = new Date()
): string[] {
  return candidates.filter((tag) => {
    const entry = mastery[tag];
    return entry !== undefined && isDue(entry, now);
  });
}

/** Tags der Auswahl, die noch nie geübt wurden. */
export function unseenTags(mastery: MasteryMap, candidates: readonly string[]): string[] {
  return candidates.filter((tag) => mastery[tag] === undefined);
}

/**
 * Anteil richtiger Antworten über die angegebenen Tags, 0 bis 1.
 *
 * Lebenszeit-Trefferquote: sinkt nach einem Fehler dauerhaft. Gehört in die
 * Elternansicht, nicht auf die Karte des Kindes - dort steht masteryProgress.
 */
export function masteryRatio(mastery: MasteryMap, tags: readonly string[]): number {
  let seen = 0;
  let correct = 0;
  for (const tag of tags) {
    const entry = mastery[tag];
    if (!entry) continue;
    seen += entry.seen;
    correct += entry.correct;
  }
  return seen === 0 ? 0 : correct / seen;
}

/**
 * Lernfortschritt über die angegebenen Tags, 0 bis 1.
 *
 * Grundlage sind die Leitner-Boxen, nicht die Trefferquote. Der Unterschied ist
 * wichtig: Eine Trefferquote (richtig/gesehen) sinkt nach einem Fehler dauerhaft
 * und erreicht nie wieder 100 Prozent - als Anzeige für ein Kind ist das
 * entmutigend und sagt nichts darüber, was es inzwischen kann. Der Boxstand
 * dagegen ist wiedergutzumachen: Wer den Tag erneut sicher beantwortet,
 * klettert zurück nach oben.
 *
 * Nie geübte Tags zählen als 0 - so zeigt die Anzeige auch die Abdeckung eines
 * Themas und nicht nur die Güte der bisherigen Antworten.
 */
export function masteryProgress(mastery: MasteryMap, tags: readonly string[]): number {
  if (tags.length === 0) return 0;

  const maximum = tags.length * (MAX_BOX - 1);
  let reached = 0;
  for (const tag of tags) {
    const entry = mastery[tag];
    if (!entry) continue;
    reached += entry.box - 1;
  }

  return reached / maximum;
}

export type WeakTag = {
  tag: string;
  errorRate: number;
  seen: number;
};

/**
 * Fehlerschwerpunkte für die Elternansicht. Die Mindest-Stichprobe verhindert,
 * dass ein einzelner Ausrutscher als Schwerpunkt erscheint.
 */
export function weakestTags(
  mastery: MasteryMap,
  options: { minSeen?: number; limit?: number } = {}
): WeakTag[] {
  const minSeen = options.minSeen ?? 5;
  const limit = options.limit ?? 10;

  return Object.entries(mastery)
    .filter(([, entry]) => entry.seen >= minSeen)
    .map(([tag, entry]) => ({
      tag,
      seen: entry.seen,
      errorRate: (entry.seen - entry.correct) / entry.seen,
    }))
    .sort((a, b) => b.errorRate - a.errorRate || b.seen - a.seen)
    .slice(0, limit);
}
