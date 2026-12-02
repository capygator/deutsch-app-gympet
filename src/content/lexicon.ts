/**
 * Zugriff auf das Verb-Lexikon.
 *
 * Die Struktur prüft lexicon.test.ts gegen lexiconSchema.ts, nicht die
 * Laufzeit - wie bei der Aufgabenbank.
 */

import verbsRaw from "./lexicon/verbs.json";
import type { Verb } from "./lexiconSchema";

export const VERBS: readonly Verb[] = verbsRaw as Verb[];

export function verbByInfinitiv(infinitiv: string): Verb | undefined {
  return VERBS.find((verb) => verb.infinitiv === infinitiv);
}
