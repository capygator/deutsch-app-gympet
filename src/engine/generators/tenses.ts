/**
 * Erzeugt die Umform-Aufgaben der Zeitformen-Zitadelle.
 *
 * Aus 44 Verben mal vier Zielzeitformen werden Aufgaben, die sich nicht
 * auswendig lernen lassen - genau dafür gibt es den Generator. Die Sätze baut
 * conjugate.ts; hier entstehen nur Kacheln, Ablenkung und Erklärung.
 *
 * Die Aufgaben werden **einmal beim Laden** erzeugt, nicht pro Runde. Damit
 * laufen sie durch denselben Content-Validator wie die handgeschriebenen und
 * sind in Tests überprüfbar - ein Generator, der erst zur Spielzeit arbeitet,
 * wäre genau das nicht.
 */

import type { Exercise } from "@/content/schema";
import { VERBS } from "@/content/lexicon";
import type { Verb } from "@/content/lexiconSchema";
import { mulberry32, seedFromString, shuffle } from "@/engine/random";
import { TENSE_LABELS, buildSentence, sentenceText } from "./conjugate";
import type { Tense } from "./conjugate";

/** Zielzeitformen. Präsens ist immer der Ausgangssatz. */
const ZIELE: readonly Tense[] = ["praeteritum", "perfekt", "plusquamperfekt", "futur1"];

/** Subjekte, alle 3. Person Singular - andere Formen kennt das Lexikon nicht. */
const SUBJEKTE = ["er", "sie", "Lara", "Tim", "der Ritter", "die Königin"] as const;

const TAG: Readonly<Record<Tense, string>> = {
  praesens: "zeitform.praesens",
  praeteritum: "zeitform.praeteritum",
  perfekt: "zeitform.perfekt",
  plusquamperfekt: "zeitform.plusquamperfekt",
  futur1: "zeitform.futur1",
};

/**
 * Überzählige Kachel: immer der Fehler, den die Zeitform nahelegt.
 * Beim Perfekt das falsche Hilfsverb, beim Präteritum die Präsensform, beim
 * Futur das Partizip.
 */
function ablenkung(verb: Verb, tense: Tense): string {
  switch (tense) {
    case "perfekt":
      return verb.hilfsverb === "haben" ? "ist" : "hat";
    case "plusquamperfekt":
      return verb.hilfsverb === "haben" ? "war" : "hatte";
    case "praeteritum":
      return verb.praesens3sg;
    case "futur1":
      return verb.partizip2;
    case "praesens":
      return verb.praeteritum3sg;
  }
}

function erklaerung(verb: Verb, tense: Tense): string {
  const hilf = verb.hilfsverb === "haben" ? "haben" : "sein";

  switch (tense) {
    case "perfekt":
      return `Das Perfekt besteht aus dem Hilfsverb „${hilf}“ und dem Partizip II „${verb.partizip2}“. Das Partizip steht am Satzende.`;
    case "plusquamperfekt":
      return `Das Plusquamperfekt nimmt dasselbe Partizip wie das Perfekt, aber das Hilfsverb im Präteritum: „${verb.hilfsverb === "haben" ? "hatte" : "war"}“.`;
    case "praeteritum":
      return verb.trennbar
        ? `Im Präteritum heißt es „${verb.praeteritum3sg}“, und das Präfix „${verb.praefix}“ rutscht ans Satzende.`
        : `Die Präteritumform von „${verb.infinitiv}“ lautet „${verb.praeteritum3sg}“.`;
    case "futur1":
      return `Futur I bildest du mit „wird“ und dem Infinitiv „${verb.infinitiv}“ am Satzende.`;
    case "praesens":
      return `Die Präsensform lautet „${verb.praesens3sg}“.`;
  }
}

function tags(verb: Verb, tense: Tense): string[] {
  const gesammelt = [TAG[tense]];
  if (tense === "perfekt" || tense === "plusquamperfekt") gesammelt.push("zeitform.hilfsverb", "zeitform.partizip2");
  if (verb.trennbar) gesammelt.push("zeitform.trennbar");
  return gesammelt;
}

/**
 * Infinitiv als ASCII-Kennung für die Aufgaben-ID.
 *
 * IDs sind Identifier und bleiben nach Projektkonvention ohne Umlaute - der
 * Infinitiv selbst behält sie natürlich.
 */
function kennung(infinitiv: string): string {
  return infinitiv
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

/** Schwierigkeit: trennbar und Plusquamperfekt sind die harten Fälle. */
function haerte(verb: Verb, tense: Tense): 1 | 2 | 3 {
  if (verb.trennbar && (tense === "perfekt" || tense === "plusquamperfekt")) return 3;
  if (tense === "plusquamperfekt" || verb.trennbar) return 2;
  if (verb.klasse === "schwach" && tense === "praeteritum") return 1;
  return 2;
}

export function generateTenseExercises(): Exercise[] {
  const aufgaben: Exercise[] = [];

  VERBS.forEach((verb, verbIndex) => {
    const subjekt = SUBJEKTE[verbIndex % SUBJEKTE.length]!;
    const ausgangssatz = sentenceText(buildSentence(verb, subjekt, "praesens"));

    for (const ziel of ZIELE) {
      const zielTokens = buildSentence(verb, subjekt, ziel);

      // Kacheln mit Herkunft mischen: So bleibt die Lösung auch dann eindeutig,
      // wenn ein Wort doppelt vorkommt.
      const mitHerkunft = [
        ...zielTokens.map((text, stelle) => ({ text, stelle })),
        { text: ablenkung(verb, ziel), stelle: -1 },
      ];
      const gemischt = shuffle(mitHerkunft, mulberry32(seedFromString(`${verb.infinitiv}-${ziel}`)));

      const tiles = gemischt.map((eintrag) => eintrag.text);
      const solution = zielTokens.map((_, stelle) =>
        gemischt.findIndex((eintrag) => eintrag.stelle === stelle)
      );

      aufgaben.push({
        id: `zeitformen-gen-${kennung(verb.infinitiv)}-${ziel}`,
        type: "transform-tiles",
        topicId: "zeitformen",
        skillTags: tags(verb, ziel),
        difficulty: haerte(verb, ziel),
        prompt: `Setze den Satz ins ${TENSE_LABELS[ziel]}.`,
        explanation: erklaerung(verb, ziel),
        sentence: ausgangssatz,
        tiles,
        solution,
      });
    }
  });

  return aufgaben;
}
