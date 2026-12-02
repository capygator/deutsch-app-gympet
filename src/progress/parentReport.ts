/**
 * Auswertungen für die Elternansicht.
 *
 * Alles hier ist ablesend und rein. Die Grundlage ist `save.history`, die seit
 * der ersten Version pro Antwort mitgeschrieben wird – genau für diesen Zweck.
 *
 * Zur Lesart der Zeitangaben: Gemessen wird die Zeit **an der Aufgabe**, vom
 * Erscheinen bis zum Prüfen. Pausen, Nachdenken mit abgewandtem Blick oder
 * Herumklicken auf der Karte zählen nicht mit. Die Zahl ist also eher eine
 * Untergrenze als die tatsächliche Lernzeit.
 */

import { TOPICS, skillTagLabel } from "@/content/topics";
import type { TopicId } from "@/content/topics";
import { masteryProgress, weakestTags } from "./mastery";
import { dayKey } from "./mastery";
import { personalBest, roundsPlayed } from "./leaderboard";
import type { Save } from "./save";

export type DayActivity = {
  /** Lokales ISO-Datum. */
  day: string;
  answers: number;
  ms: number;
};

/** Aktivität der letzten Tage, von alt nach neu. Leere Tage sind enthalten. */
export function dailyActivity(save: Save, days: number, now: Date = new Date()): DayActivity[] {
  const zeitraum: DayActivity[] = [];
  const index = new Map<string, DayActivity>();

  for (let versatz = days - 1; versatz >= 0; versatz -= 1) {
    const tag = new Date(now.getTime());
    tag.setDate(tag.getDate() - versatz);
    const eintrag: DayActivity = { day: dayKey(tag), answers: 0, ms: 0 };
    zeitraum.push(eintrag);
    index.set(eintrag.day, eintrag);
  }

  for (const antwort of save.history) {
    const zeitpunkt = new Date(antwort.at);
    if (Number.isNaN(zeitpunkt.getTime())) continue;
    const treffer = index.get(dayKey(zeitpunkt));
    if (!treffer) continue;
    treffer.answers += 1;
    treffer.ms += antwort.ms;
  }

  return zeitraum;
}

export type TopicSummary = {
  topicId: TopicId;
  title: string;
  answers: number;
  correct: number;
  /** Trefferquote über alle Antworten, 0 bis 1. */
  accuracy: number;
  /** Lernfortschritt nach Leitner-Boxen, 0 bis 1. */
  progress: number;
  rounds: number;
  /** Bestes Rundenergebnis in Punkten. */
  best: number;
  bossCleared: boolean;
};

export function topicSummary(save: Save, topicId: TopicId): TopicSummary {
  let answers = 0;
  let correct = 0;

  for (const antwort of save.history) {
    if (antwort.topicId !== topicId) continue;
    answers += 1;
    if (antwort.correct) correct += 1;
  }

  return {
    topicId,
    title: TOPICS[topicId].title,
    answers,
    correct,
    accuracy: answers === 0 ? 0 : correct / answers,
    progress: masteryProgress(save.mastery, TOPICS[topicId].skillTags),
    rounds: roundsPlayed(save, topicId),
    best: personalBest(save, topicId),
    bossCleared: save.regions[topicId].bossCleared,
  };
}

export type WeakSpot = {
  tag: string;
  label: string;
  errorRate: number;
  seen: number;
};

/**
 * Ab dieser Fehlerquote gilt ein Lernziel als Schwerpunkt.
 *
 * Ohne Schwelle wäre die Liste eine Rangliste aller Lernziele, und die zwei
 * echten Problemfälle gingen zwischen acht Einträgen mit 12 Prozent unter.
 */
export const SCHWERPUNKT_AB = 0.25;

/**
 * Fehlerschwerpunkte in Klartext.
 *
 * Zwei Filter: Die Mindest-Stichprobe aus `weakestTags` verhindert, dass ein
 * einzelner Ausrutscher zählt, und SCHWERPUNKT_AB sortiert aus, was gut genug
 * sitzt. Eine leere Liste ist hier eine gute Nachricht, keine fehlende Angabe.
 */
export function weakSpots(save: Save, limit = 10): WeakSpot[] {
  return weakestTags(save.mastery, { limit })
    .filter((eintrag) => eintrag.errorRate >= SCHWERPUNKT_AB)
    .map((eintrag) => ({ ...eintrag, label: skillTagLabel(eintrag.tag) }));
}

/** Summe der Bearbeitungszeit über alle Antworten. */
export function totalLearningMs(save: Save): number {
  return save.history.reduce((summe, antwort) => summe + antwort.ms, 0);
}

/** Zahl der Tage, an denen überhaupt geübt wurde. */
export function activeDays(save: Save): number {
  const tage = new Set<string>();
  for (const antwort of save.history) {
    const zeitpunkt = new Date(antwort.at);
    if (Number.isNaN(zeitpunkt.getTime())) continue;
    tage.add(dayKey(zeitpunkt));
  }
  return tage.size;
}
