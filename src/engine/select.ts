/**
 * Auswahl der Aufgaben für eine Runde.
 *
 * Reihenfolge der Quellen:
 *   1. fällige Skill-Tags (Leitner) - damit Fehlerschwerpunkte wiederkommen
 *   2. noch nie geübte Tags, leicht vor schwer - damit der Einstieg gelingt
 *   3. freie Auswahl - damit immer genug Aufgaben zusammenkommen
 *
 * Quelle 1 bekommt höchstens DUE_SHARE der Runde, sonst fühlt sich das Spiel
 * wie eine Strafrunde an.
 */

import type { Exercise } from "@/content/schema";
import { dueTags, unseenTags } from "@/progress/mastery";
import type { MasteryMap } from "@/progress/mastery";
import { shuffle } from "./random";

/** Anteil der Runde, der maximal aus fälligen Tags kommt. */
export const DUE_SHARE = 0.7;

export type SelectOptions = {
  exercises: readonly Exercise[];
  mastery: MasteryMap;
  count: number;
  now?: Date;
  random?: () => number;
};

export function selectExercises(options: SelectOptions): Exercise[] {
  const { exercises, mastery, count } = options;
  if (count <= 0 || exercises.length === 0) return [];

  const now = options.now ?? new Date();
  const random = options.random ?? Math.random;

  const allTags = [...new Set(exercises.flatMap((exercise) => exercise.skillTags))];
  const due = new Set(dueTags(mastery, allTags, now));
  const unseen = new Set(unseenTags(mastery, allTags));

  const picked: Exercise[] = [];
  const takenIds = new Set<string>();

  const take = (candidates: readonly Exercise[], limit: number) => {
    for (const exercise of candidates) {
      if (picked.length >= limit) break;
      if (takenIds.has(exercise.id)) continue;
      picked.push(exercise);
      takenIds.add(exercise.id);
    }
  };

  const duePool = shuffle(
    exercises.filter((exercise) => exercise.skillTags.some((tag) => due.has(tag))),
    random
  );
  take(duePool, Math.min(count, Math.round(count * DUE_SHARE)));

  const unseenPool = shuffle(
    exercises.filter((exercise) => exercise.skillTags.some((tag) => unseen.has(tag))),
    random
  ).sort((a, b) => a.difficulty - b.difficulty);
  take(unseenPool, count);

  take(shuffle(exercises, random), count);

  return picked;
}

export type BossSelectOptions = {
  exercises: readonly Exercise[];
  count: number;
  random?: () => number;
};

/**
 * Auswahl für den Boss-Kampf.
 *
 * Zwei Ziele, in dieser Reihenfolge: Jeder Skill-Tag der Region soll
 * vorkommen - sonst lässt sich der Boss durch eine Wissenslücke tricksen -
 * und die Auswahl soll schwerer sein als eine normale Runde. Der Lernstand
 * spielt hier bewusst keine Rolle: Der Boss prüft die ganze Region, nicht nur
 * das, was gerade fällig ist.
 */
export function selectBossExercises(options: BossSelectOptions): Exercise[] {
  const { exercises, count } = options;
  if (count <= 0 || exercises.length === 0) return [];

  const random = options.random ?? Math.random;

  // Erst mischen, dann nach Schwierigkeit sortieren: Bei gleicher
  // Schwierigkeit entscheidet der Zufall, nicht die Reihenfolge in der Datei.
  const nachHaerte = shuffle(exercises, random).sort((a, b) => b.difficulty - a.difficulty);

  const gewaehlt: Exercise[] = [];
  const genommen = new Set<string>();
  const abgedeckt = new Set<string>();

  // Erster Durchgang: alles mitnehmen, was einen neuen Tag bringt.
  for (const exercise of nachHaerte) {
    if (gewaehlt.length >= count) break;
    if (exercise.skillTags.some((tag) => !abgedeckt.has(tag))) {
      gewaehlt.push(exercise);
      genommen.add(exercise.id);
      for (const tag of exercise.skillTags) abgedeckt.add(tag);
    }
  }

  // Zweiter Durchgang: auffüllen, schwerste zuerst.
  for (const exercise of nachHaerte) {
    if (gewaehlt.length >= count) break;
    if (!genommen.has(exercise.id)) {
      gewaehlt.push(exercise);
      genommen.add(exercise.id);
    }
  }

  return gewaehlt;
}
