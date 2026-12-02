/**
 * Lesezugriffe auf die gespielten Runden.
 *
 * Nur Selektoren, keine Zustandsübergänge - deshalb liegt das hier und nicht in
 * actions.ts. Die gespielten Runden (`save.runs`) sind die einzige Quelle für
 * jede Punkte- und Rekordanzeige; `regions[topicId].bestScore` hält dieselbe
 * Tatsache, wird von der Oberfläche aber nicht gelesen.
 */

import type { TopicId } from "@/content/topics";
import type { Run, Save } from "./save";

/** Punkte absteigend; bei Gleichstand steht der neuere Lauf vorn. */
export function bestRuns(save: Save, topicId: TopicId, limit = 10): Run[] {
  // Kopie vor dem Sortieren: sort mutiert, und save.runs gehört dem Spielstand.
  return [...save.runs]
    .filter((run) => run.topicId === topicId)
    .sort((a, b) => b.points - a.points || b.at.localeCompare(a.at))
    .slice(0, limit);
}

/** Beste Punktzahl der Region, 0 wenn sie noch nie gespielt wurde. */
export function personalBest(save: Save, topicId: TopicId): number {
  let best = 0;
  for (const run of save.runs) {
    if (run.topicId === topicId && run.points > best) best = run.points;
  }
  return best;
}

/** Gespielte Runden, wahlweise nur die einer Region. */
export function roundsPlayed(save: Save, topicId?: TopicId): number {
  if (topicId === undefined) return save.runs.length;
  return save.runs.filter((run) => run.topicId === topicId).length;
}

/** Summe aller Punkte über alle Regionen. */
export function totalPoints(save: Save): number {
  return save.runs.reduce((sum, run) => sum + run.points, 0);
}
