/**
 * Satzbau in den fünf Zeitformen.
 *
 * Bewusst eng gehalten: Gebaut wird ausschließlich der einfache Hauptsatz
 * "Subjekt – Verb – feste Ergänzung" in der 3. Person Singular. Alles, was
 * darüber hinausginge (Nebensätze, wechselnde Objekte, Umstellungen), wäre die
 * Stelle, an der ein Generator falsche Sätze erzeugt - und ein falscher Satz
 * in einem Lernspiel ist schlimmer als ein fehlender.
 *
 * Die Verbformen selbst kommen aus dem Lexikon, nicht aus Regeln. Deutsche
 * Stammformen sind zu unregelmäßig, um sie zu berechnen.
 */

import type { Verb } from "@/content/lexiconSchema";

export const TENSES = [
  "praesens",
  "praeteritum",
  "perfekt",
  "plusquamperfekt",
  "futur1",
] as const;

export type Tense = (typeof TENSES)[number];

export const TENSE_LABELS: Readonly<Record<Tense, string>> = {
  praesens: "Präsens",
  praeteritum: "Präteritum",
  perfekt: "Perfekt",
  plusquamperfekt: "Plusquamperfekt",
  futur1: "Futur I",
};

/** Hilfsverb in der 3. Person Singular, je Zeitform. */
const HILFSVERB_FORMEN: Readonly<Record<"haben" | "sein", { perfekt: string; plusquamperfekt: string }>> = {
  haben: { perfekt: "hat", plusquamperfekt: "hatte" },
  sein: { perfekt: "ist", plusquamperfekt: "war" },
};

function grossschreiben(wort: string): string {
  return wort.charAt(0).toUpperCase() + wort.slice(1);
}

function restTokens(verb: Verb): string[] {
  return verb.rest.split(" ").filter((teil) => teil.length > 0);
}

/**
 * Baut den Satz als Token-Liste, ohne Satzzeichen.
 *
 * Token statt fertigem Text, weil die Kachel-Aufgaben genau diese Einheiten
 * brauchen - und weil sich so prüfen lässt, dass nichts zusammenklebt.
 */
export function buildSentence(verb: Verb, subjekt: string, tense: Tense): string[] {
  const kopf = grossschreiben(subjekt);
  const rest = restTokens(verb);
  const hilf = HILFSVERB_FORMEN[verb.hilfsverb];

  switch (tense) {
    case "praesens":
      return [kopf, verb.praesens3sg, ...rest, ...(verb.trennbar ? [verb.praefix!] : [])];

    case "praeteritum":
      return [kopf, verb.praeteritum3sg, ...rest, ...(verb.trennbar ? [verb.praefix!] : [])];

    case "perfekt":
      return [kopf, hilf.perfekt, ...rest, verb.partizip2];

    case "plusquamperfekt":
      return [kopf, hilf.plusquamperfekt, ...rest, verb.partizip2];

    case "futur1":
      return [kopf, "wird", ...rest, verb.infinitiv];
  }
}

/** Token-Liste als lesbarer Satz mit Punkt. */
export function sentenceText(tokens: readonly string[]): string {
  return `${tokens.join(" ")}.`;
}
