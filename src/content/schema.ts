/**
 * zod-Schemata der Aufgabenbank.
 *
 * Die Schemata sind die einzige Wahrheit über das Format der Aufgaben-JSON.
 * Der Content-Validator (siehe engine/validateContent.ts) prüft die komplette
 * Bank dagegen in einem Test, damit fachlich oder strukturell kaputte Aufgaben
 * nie bis zum Kind durchkommen.
 */

import { z } from "zod";
import { TOPIC_IDS, isSkillTag } from "./topics";

const identifier = z
  .string()
  .min(1)
  .regex(/^[a-z0-9-]+$/, "IDs nur aus Kleinbuchstaben, Ziffern und Bindestrichen");

const skillTag = z.string().refine(isSkillTag, {
  message: "Unbekannter Skill-Tag, fehlt er in content/topics.ts?",
});

/** Felder, die jede Aufgabe unabhängig vom Typ hat. */
const exerciseBase = {
  id: identifier,
  topicId: z.enum(TOPIC_IDS),
  skillTags: z.array(skillTag).min(1),
  /** 1 = Einstieg, 2 = Standard, 3 = Boss-taugliche Härte. */
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** Aufgabenstellung in kindgerechter Sprache. */
  prompt: z.string().min(1),
  /** Optionaler Tipp, im Boss-Kampf ausgeblendet. */
  hint: z.string().min(1).optional(),
  /** Erklärung nach der Antwort, immer vorhanden: hier passiert das Lernen. */
  explanation: z.string().min(1),
};

export const multipleChoiceExerciseSchema = z.object({
  ...exerciseBase,
  type: z.literal("multiple-choice"),
  options: z
    .array(
      z.object({
        id: identifier,
        text: z.string().min(1),
      })
    )
    .min(3)
    .max(4),
  correctOptionId: identifier,
});

export const tapClassifyExerciseSchema = z.object({
  ...exerciseBase,
  type: z.literal("tap-classify"),
  /**
   * Der Satz, in Tokens zerlegt. Satzzeichen stehen als eigenes Token, damit
   * die Oberfläche sie darstellen, aber nicht anklickbar machen kann.
   * Die Lösung verweist auf Indizes, nicht auf Wortlaute - damit ist ein
   * doppelt vorkommendes Wort niemals ambig.
   */
  tokens: z.array(z.string().min(1)).min(2),
  /** Kategorien, auf die zugeordnet wird. Eine Kategorie heißt: anklicken. */
  categories: z
    .array(
      z.object({
        id: identifier,
        label: z.string().min(1),
      })
    )
    .min(1)
    .max(5),
  solution: z
    .array(
      z.object({
        tokenIndex: z.number().int().nonnegative(),
        categoryId: identifier,
      })
    )
    .min(1),
});

export const transformTilesExerciseSchema = z.object({
  ...exerciseBase,
  type: z.literal("transform-tiles"),
  /** Ausgangssatz, der umgeformt werden soll. Wird nur angezeigt. */
  sentence: z.string().min(1),
  /**
   * Kacheln in Anzeigereihenfolge. Mehr Kacheln als die Lösung braucht sind
   * erlaubt und erwünscht - ein falsches Hilfsverb als Ablenkung ist genau
   * der Fehler, den die Aufgabe prüfen soll.
   */
  tiles: z.array(z.string().min(1)).min(2),
  /**
   * Indizes der tiles in der richtigen Reihenfolge. Indizes statt Wortlaute,
   * damit ein doppelt vorkommendes Wort nie mehrdeutig wird.
   */
  solution: z.array(z.number().int().nonnegative()).min(2),
});

export const clozeTilesExerciseSchema = z.object({
  ...exerciseBase,
  type: z.literal("cloze-tiles"),
  /**
   * Satzteile. Zwischen je zwei Teilen liegt eine Lücke, es gibt also immer
   * genau ein Segment mehr als Lücken. Leere Segmente sind erlaubt, damit eine
   * Lücke auch am Satzanfang stehen kann.
   */
  segments: z.array(z.string()).min(2),
  /** Gemeinsamer Vorrat für alle Lücken, mit Ablenkung. */
  options: z.array(z.string().min(1)).min(2),
  /** Index der richtigen Kachel je Lücke, in Reihenfolge der Lücken. */
  solution: z.array(z.number().int().nonnegative()).min(1),
});

export const bucketSortExerciseSchema = z.object({
  ...exerciseBase,
  type: z.literal("bucket-sort"),
  /** Wörter, die einzuordnen sind. Anders als bei tap-classify ohne Satz. */
  items: z.array(z.string().min(1)).min(3),
  buckets: z
    .array(z.object({ id: identifier, label: z.string().min(1) }))
    .min(2)
    .max(4),
  /** Eimer je Wort, in Reihenfolge der items. Jedes Wort muss einsortiert werden. */
  solution: z.array(identifier).min(3),
});

export const exerciseSchema = z.discriminatedUnion("type", [
  multipleChoiceExerciseSchema,
  tapClassifyExerciseSchema,
  transformTilesExerciseSchema,
  clozeTilesExerciseSchema,
  bucketSortExerciseSchema,
]);

export const exerciseBankSchema = z.array(exerciseSchema);

export type MultipleChoiceExercise = z.infer<typeof multipleChoiceExerciseSchema>;
export type TapClassifyExercise = z.infer<typeof tapClassifyExerciseSchema>;
export type TransformTilesExercise = z.infer<typeof transformTilesExerciseSchema>;
export type ClozeTilesExercise = z.infer<typeof clozeTilesExerciseSchema>;
export type BucketSortExercise = z.infer<typeof bucketSortExerciseSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type ExerciseType = Exercise["type"];
