/**
 * Bewertung einer Antwort. Reine Funktion ohne Zustand.
 *
 * Bewertet wird binär richtig/falsch (daran hängt die XP-Gutschrift), aber
 * das Ergebnis nennt zusätzlich die einzelnen Fehlstellen, damit die
 * Oberfläche zeigen kann, *welches* Wort falsch zugeordnet war.
 */

import type { Exercise } from "@/content/schema";

export type MultipleChoiceAnswer = {
  type: "multiple-choice";
  /** null bedeutet: noch nichts ausgewählt. */
  optionId: string | null;
};

export type TokenAssignment = {
  tokenIndex: number;
  categoryId: string;
};

export type TapClassifyAnswer = {
  type: "tap-classify";
  assignments: TokenAssignment[];
};

export type TransformTilesAnswer = {
  type: "transform-tiles";
  /** Indizes der gelegten Kacheln in der gelegten Reihenfolge. */
  order: number[];
};

export type ClozeTilesAnswer = {
  type: "cloze-tiles";
  /** Gewählte Kachel je Lücke; null bedeutet: noch leer. */
  filled: (number | null)[];
};

export type BucketSortAnswer = {
  type: "bucket-sort";
  /** Eimer je Wort; null bedeutet: noch nicht einsortiert. */
  placed: (string | null)[];
};

export type Answer =
  | MultipleChoiceAnswer
  | TapClassifyAnswer
  | TransformTilesAnswer
  | ClozeTilesAnswer
  | BucketSortAnswer;

export type MultipleChoiceResult = {
  type: "multiple-choice";
  correct: boolean;
  correctOptionId: string;
};

export type TapClassifyResult = {
  type: "tap-classify";
  correct: boolean;
  /** Zugeordnet, aber falsch - inklusive Wörter, die gar nicht gehören. */
  wrongTokenIndices: number[];
  /** Haette zugeordnet werden müssen, wurde aber übersehen. */
  missingTokenIndices: number[];
};

export type TransformTilesResult = {
  type: "transform-tiles";
  correct: boolean;
  /** Der richtige Satz im Klartext, für die Rückmeldung. */
  solutionText: string;
};

export type ClozeTilesResult = {
  type: "cloze-tiles";
  correct: boolean;
  /** Lücken, die falsch oder leer geblieben sind. */
  wrongGaps: number[];
  /** Die richtigen Wörter je Lücke, für die Rückmeldung. */
  solutionTexts: string[];
};

export type BucketSortResult = {
  type: "bucket-sort";
  correct: boolean;
  /** Wörter, die im falschen Eimer oder gar nicht einsortiert sind. */
  wrongItems: number[];
};

export type GradeResult =
  | MultipleChoiceResult
  | TapClassifyResult
  | TransformTilesResult
  | ClozeTilesResult
  | BucketSortResult;

export function grade(exercise: Exercise, answer: Answer): GradeResult {
  if (exercise.type !== answer.type) {
    throw new Error(
      `Antworttyp "${answer.type}" passt nicht zur Aufgabe "${exercise.id}" (${exercise.type})`
    );
  }

  if (exercise.type === "multiple-choice" && answer.type === "multiple-choice") {
    return {
      type: "multiple-choice",
      correct: answer.optionId === exercise.correctOptionId,
      correctOptionId: exercise.correctOptionId,
    };
  }

  if (exercise.type === "tap-classify" && answer.type === "tap-classify") {
    // Bei doppelter Zuordnung desselben Tokens gilt die letzte - so verhält
    // sich auch die Oberfläche, in der man eine Zuordnung überschreiben kann.
    const given = new Map<number, string>();
    for (const assignment of answer.assignments) {
      given.set(assignment.tokenIndex, assignment.categoryId);
    }

    const expected = new Map<number, string>();
    for (const entry of exercise.solution) {
      expected.set(entry.tokenIndex, entry.categoryId);
    }

    const wrongTokenIndices: number[] = [];
    for (const [tokenIndex, categoryId] of given) {
      if (expected.get(tokenIndex) !== categoryId) wrongTokenIndices.push(tokenIndex);
    }

    const missingTokenIndices: number[] = [];
    for (const tokenIndex of expected.keys()) {
      if (!given.has(tokenIndex)) missingTokenIndices.push(tokenIndex);
    }

    wrongTokenIndices.sort((a, b) => a - b);
    missingTokenIndices.sort((a, b) => a - b);

    return {
      type: "tap-classify",
      correct: wrongTokenIndices.length === 0 && missingTokenIndices.length === 0,
      wrongTokenIndices,
      missingTokenIndices,
    };
  }

  if (exercise.type === "transform-tiles" && answer.type === "transform-tiles") {
    const richtig =
      answer.order.length === exercise.solution.length &&
      answer.order.every((index, stelle) => index === exercise.solution[stelle]);

    return {
      type: "transform-tiles",
      correct: richtig,
      solutionText: exercise.solution
        .map((index) => exercise.tiles[index] ?? "")
        .join(" ")
        .trim(),
    };
  }

  if (exercise.type === "cloze-tiles" && answer.type === "cloze-tiles") {
    const wrongGaps: number[] = [];
    exercise.solution.forEach((richtig, luecke) => {
      if (answer.filled[luecke] !== richtig) wrongGaps.push(luecke);
    });

    return {
      type: "cloze-tiles",
      correct: wrongGaps.length === 0,
      wrongGaps,
      solutionTexts: exercise.solution.map((index) => exercise.options[index] ?? ""),
    };
  }

  if (exercise.type === "bucket-sort" && answer.type === "bucket-sort") {
    const wrongItems: number[] = [];
    exercise.solution.forEach((bucket, stelle) => {
      if (answer.placed[stelle] !== bucket) wrongItems.push(stelle);
    });

    return { type: "bucket-sort", correct: wrongItems.length === 0, wrongItems };
  }

  throw new Error(`Unbekannter Aufgabentyp in "${exercise.id}"`);
}
