/**
 * Zugriff auf die Aufgabenbank.
 *
 * Die JSON-Dateien werden hier als Rohdaten eingebunden. Ihre Struktur prüft
 * der Content-Validator in einem Test (engine/validateContent.test.ts), nicht
 * die Laufzeit - deshalb darf die Oberfläche sie als typisiert behandeln.
 */

import kasusRaw from "./exercises/kasus.json";
import wortartenRaw from "./exercises/wortarten.json";
import type { Exercise } from "./schema";
import type { TopicId } from "./topics";

/** Rohdaten je Thema. Themen ohne Bank fehlen hier noch (siehe Plan, Phase 3). */
export const RAW_EXERCISE_BANK: Partial<Record<TopicId, unknown[]>> = {
  wortarten: wortartenRaw,
  kasus: kasusRaw,
};

/** Mindestanzahl Aufgaben, damit sich innerhalb einer Sitzung nichts wiederholt. */
export const MIN_EXERCISES_PER_TOPIC = 30;

export const EXERCISES: readonly Exercise[] = Object.values(RAW_EXERCISE_BANK)
  .filter((entries): entries is unknown[] => Array.isArray(entries))
  .flat() as Exercise[];

const BY_TOPIC = new Map<TopicId, Exercise[]>();
for (const exercise of EXERCISES) {
  const bucket = BY_TOPIC.get(exercise.topicId);
  if (bucket) bucket.push(exercise);
  else BY_TOPIC.set(exercise.topicId, [exercise]);
}

const BY_ID = new Map<string, Exercise>(EXERCISES.map((exercise) => [exercise.id, exercise]));

/** Alle Aufgaben eines Themas. Leeres Array, solange das Thema keinen Inhalt hat. */
export function exercisesForTopic(topicId: TopicId): readonly Exercise[] {
  return BY_TOPIC.get(topicId) ?? [];
}

export function exerciseById(id: string): Exercise | undefined {
  return BY_ID.get(id);
}

/** Themen, die schon spielbar sind. */
export function topicsWithContent(): TopicId[] {
  return [...BY_TOPIC.keys()];
}
