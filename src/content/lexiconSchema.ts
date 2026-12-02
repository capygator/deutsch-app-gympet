/**
 * Schema des Verb-Lexikons.
 *
 * Grundlage der Zeitformen-Generatoren. Gespeichert werden die Stammformen,
 * nicht fertige Sätze - die Wortstellung übernimmt der Generator, weil sie
 * sich je nach Zeitform unterscheidet.
 *
 * Bei trennbaren Verben gilt: praesens3sg und praeteritum3sg stehen **ohne**
 * Präfix (das wandert im Hauptsatz ans Ende), partizip2 und infinitiv **mit**.
 */

import { z } from "zod";

export const verbSchema = z.object({
  infinitiv: z.string().min(2),
  /** 3. Person Singular Präsens, bei trennbaren Verben ohne Präfix. */
  praesens3sg: z.string().min(2),
  /** 3. Person Singular Präteritum, bei trennbaren Verben ohne Präfix. */
  praeteritum3sg: z.string().min(2),
  /** Partizip II, bei trennbaren Verben mit eingebautem Präfix. */
  partizip2: z.string().min(2),
  hilfsverb: z.enum(["haben", "sein"]),
  trennbar: z.boolean(),
  /** Nur bei trennbaren Verben: das abtrennbare Präfix. */
  praefix: z.string().min(2).optional(),
  klasse: z.enum(["schwach", "stark", "gemischt"]),
  /**
   * Feste Satzergänzung, die in jeder Zeitform unverändert bleibt. Leer
   * erlaubt - dann besteht der Satz nur aus Subjekt und Verb.
   */
  rest: z.string(),
});

export const verbLexiconSchema = z.array(verbSchema).min(20);

export type Verb = z.infer<typeof verbSchema>;
