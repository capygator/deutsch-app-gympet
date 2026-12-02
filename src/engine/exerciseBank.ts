/**
 * Die Aufgabenbank, aus der gespielt wird.
 *
 * Sie setzt sich aus zwei Quellen zusammen: den handgeschriebenen Aufgaben aus
 * content/ und den erzeugten aus generators/. Zusammengesetzt wird hier und
 * nicht in content/bank.ts, weil die Abhängigkeiten nur in eine Richtung
 * laufen dürfen - content darf nichts aus engine wissen.
 */

import { STATIC_EXERCISE_BANK } from "@/content/bank";
import type { Exercise } from "@/content/schema";
import type { TopicId } from "@/content/topics";
import { generateTenseExercises } from "./generators/tenses";

/** Mindestanzahl Aufgaben, damit sich innerhalb einer Sitzung nichts wiederholt. */
export const MIN_EXERCISES_PER_TOPIC = 30;

/** Erzeugte Aufgaben je Thema. Einmal beim Laden, nicht pro Runde. */
const GENERATED: Partial<Record<TopicId, Exercise[]>> = {
  zeitformen: generateTenseExercises(),
};

/**
 * Rohdaten je Thema für den Content-Validator: statisch und erzeugt
 * nebeneinander, damit beide durch dieselbe Prüfung laufen.
 */
export const RAW_EXERCISE_BANK: Partial<Record<TopicId, unknown[]>> = Object.fromEntries(
  [...new Set([...Object.keys(STATIC_EXERCISE_BANK), ...Object.keys(GENERATED)])].map((topicId) => [
    topicId,
    [
      ...(STATIC_EXERCISE_BANK[topicId as TopicId] ?? []),
      ...(GENERATED[topicId as TopicId] ?? []),
    ],
  ])
);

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
