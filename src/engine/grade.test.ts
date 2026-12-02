import { describe, expect, it } from "vitest";
import type {
  ClozeTilesExercise,
  MultipleChoiceExercise,
  TapClassifyExercise,
  TransformTilesExercise,
} from "@/content/schema";
import { grade } from "./grade";

const choice: MultipleChoiceExercise = {
  id: "wortarten-mc-test",
  type: "multiple-choice",
  topicId: "wortarten",
  skillTags: ["wortart.adverb"],
  difficulty: 2,
  prompt: "Welche Wortart ist \"gestern\"?",
  explanation: "\"gestern\" ist ein Adverb der Zeit.",
  options: [
    { id: "a", text: "Adjektiv" },
    { id: "b", text: "Adverb" },
    { id: "c", text: "Nomen" },
  ],
  correctOptionId: "b",
};

const classify: TapClassifyExercise = {
  id: "wortarten-tc-test",
  type: "tap-classify",
  topicId: "wortarten",
  skillTags: ["wortart.nomen", "wortart.verb"],
  difficulty: 2,
  prompt: "Ordne Nomen und Verb zu.",
  explanation: "\"Hund\" ist das Nomen, \"bellt\" das Verb.",
  tokens: ["Der", "Hund", "bellt", "."],
  categories: [
    { id: "nomen", label: "Nomen" },
    { id: "verb", label: "Verb" },
  ],
  solution: [
    { tokenIndex: 1, categoryId: "nomen" },
    { tokenIndex: 2, categoryId: "verb" },
  ],
};

describe("grade bei multiple-choice", () => {
  it("erkennt die richtige Option", () => {
    const result = grade(choice, { type: "multiple-choice", optionId: "b" });
    expect(result).toEqual({ type: "multiple-choice", correct: true, correctOptionId: "b" });
  });

  it("erkennt eine falsche Option", () => {
    const result = grade(choice, { type: "multiple-choice", optionId: "a" });
    expect(result.correct).toBe(false);
  });

  it("wertet eine fehlende Auswahl als falsch", () => {
    const result = grade(choice, { type: "multiple-choice", optionId: null });
    expect(result.correct).toBe(false);
  });

  it("wertet eine unbekannte Option als falsch statt zu werfen", () => {
    const result = grade(choice, { type: "multiple-choice", optionId: "gibt-es-nicht" });
    expect(result.correct).toBe(false);
  });
});

describe("grade bei tap-classify", () => {
  it("erkennt die vollständig richtige Zuordnung", () => {
    const result = grade(classify, {
      type: "tap-classify",
      assignments: [
        { tokenIndex: 2, categoryId: "verb" },
        { tokenIndex: 1, categoryId: "nomen" },
      ],
    });
    expect(result.correct).toBe(true);
    if (result.type !== "tap-classify") throw new Error("falscher Ergebnistyp");
    expect(result.wrongTokenIndices).toEqual([]);
    expect(result.missingTokenIndices).toEqual([]);
  });

  it("meldet eine vertauschte Kategorie als falsch und nennt das Token", () => {
    const result = grade(classify, {
      type: "tap-classify",
      assignments: [
        { tokenIndex: 1, categoryId: "verb" },
        { tokenIndex: 2, categoryId: "nomen" },
      ],
    });
    if (result.type !== "tap-classify") throw new Error("falscher Ergebnistyp");
    expect(result.correct).toBe(false);
    expect(result.wrongTokenIndices).toEqual([1, 2]);
  });

  it("meldet eine unvollständige Zuordnung als falsch", () => {
    const result = grade(classify, {
      type: "tap-classify",
      assignments: [{ tokenIndex: 1, categoryId: "nomen" }],
    });
    if (result.type !== "tap-classify") throw new Error("falscher Ergebnistyp");
    expect(result.correct).toBe(false);
    expect(result.missingTokenIndices).toEqual([2]);
    expect(result.wrongTokenIndices).toEqual([]);
  });

  it("zählt ein zusätzlich markiertes Wort als Fehler", () => {
    const result = grade(classify, {
      type: "tap-classify",
      assignments: [
        { tokenIndex: 0, categoryId: "nomen" },
        { tokenIndex: 1, categoryId: "nomen" },
        { tokenIndex: 2, categoryId: "verb" },
      ],
    });
    if (result.type !== "tap-classify") throw new Error("falscher Ergebnistyp");
    expect(result.correct).toBe(false);
    expect(result.wrongTokenIndices).toEqual([0]);
  });

  it("lässt bei doppelter Zuordnung desselben Tokens die letzte gelten", () => {
    const result = grade(classify, {
      type: "tap-classify",
      assignments: [
        { tokenIndex: 1, categoryId: "verb" },
        { tokenIndex: 1, categoryId: "nomen" },
        { tokenIndex: 2, categoryId: "verb" },
      ],
    });
    expect(result.correct).toBe(true);
  });

  it("wertet eine leere Zuordnung als falsch", () => {
    const result = grade(classify, { type: "tap-classify", assignments: [] });
    expect(result.correct).toBe(false);
  });
});

describe("grade bei nicht passender Antwort", () => {
  it("wirft, wenn Antworttyp und Aufgabentyp nicht zusammengehören", () => {
    expect(() => grade(choice, { type: "tap-classify", assignments: [] })).toThrow();
  });
});

const transform: TransformTilesExercise = {
  id: "zeitformen-tt-test",
  type: "transform-tiles",
  topicId: "zeitformen",
  skillTags: ["zeitform.perfekt"],
  difficulty: 2,
  prompt: "Setze den Satz ins Perfekt.",
  explanation: "Perfekt mit „sein“: Er ist nach Hause gegangen.",
  sentence: "Er geht nach Hause.",
  // 0:Er 1:ist 2:hat 3:nach 4:Hause 5:gegangen
  tiles: ["Er", "ist", "hat", "nach", "Hause", "gegangen"],
  solution: [0, 1, 3, 4, 5],
};

describe("grade bei transform-tiles", () => {
  it("erkennt die richtige Reihenfolge", () => {
    const result = grade(transform, { type: "transform-tiles", order: [0, 1, 3, 4, 5] });
    expect(result.correct).toBe(true);
  });

  it("erkennt das falsche Hilfsverb", () => {
    const result = grade(transform, { type: "transform-tiles", order: [0, 2, 3, 4, 5] });
    expect(result.correct).toBe(false);
  });

  it("erkennt eine falsche Wortstellung", () => {
    const result = grade(transform, { type: "transform-tiles", order: [0, 1, 5, 3, 4] });
    expect(result.correct).toBe(false);
  });

  it("wertet einen unvollständigen Satz als falsch", () => {
    const result = grade(transform, { type: "transform-tiles", order: [0, 1, 3] });
    expect(result.correct).toBe(false);
  });

  it("wertet eine leere Antwort als falsch", () => {
    expect(grade(transform, { type: "transform-tiles", order: [] }).correct).toBe(false);
  });

  it("nennt den richtigen Satz im Ergebnis", () => {
    const result = grade(transform, { type: "transform-tiles", order: [] });
    if (result.type !== "transform-tiles") throw new Error("falscher Ergebnistyp");
    expect(result.solutionText).toBe("Er ist nach Hause gegangen");
  });
});

const cloze: ClozeTilesExercise = {
  id: "pronomen-cl-test",
  type: "cloze-tiles",
  topicId: "pronomen",
  skillTags: ["pronomen.personal"],
  difficulty: 2,
  prompt: "Setze das richtige Personalpronomen ein.",
  explanation: "Nach „sehen“ steht der Akkusativ: ihn.",
  segments: ["Ich sehe", "."],
  options: ["er", "ihn", "ihm"],
  solution: [1],
};

describe("grade bei cloze-tiles", () => {
  it("erkennt die richtige Kachel", () => {
    const result = grade(cloze, { type: "cloze-tiles", filled: [1] });
    expect(result.correct).toBe(true);
  });

  it("erkennt den falschen Kasus", () => {
    const result = grade(cloze, { type: "cloze-tiles", filled: [2] });
    if (result.type !== "cloze-tiles") throw new Error("falscher Ergebnistyp");
    expect(result.correct).toBe(false);
    expect(result.wrongGaps).toEqual([0]);
  });

  it("wertet eine leere Lücke als falsch", () => {
    const result = grade(cloze, { type: "cloze-tiles", filled: [null] });
    expect(result.correct).toBe(false);
  });

  it("nennt das richtige Wort im Ergebnis", () => {
    const result = grade(cloze, { type: "cloze-tiles", filled: [null] });
    if (result.type !== "cloze-tiles") throw new Error("falscher Ergebnistyp");
    expect(result.solutionTexts).toEqual(["ihn"]);
  });

  it("meldet bei mehreren Lücken nur die falschen", () => {
    const zwei: ClozeTilesExercise = {
      ...cloze,
      id: "pronomen-cl-zwei",
      segments: ["", "sieht", "."],
      options: ["Er", "ihn", "Ihm"],
      solution: [0, 1],
    };

    const result = grade(zwei, { type: "cloze-tiles", filled: [0, 2] });
    if (result.type !== "cloze-tiles") throw new Error("falscher Ergebnistyp");
    expect(result.wrongGaps).toEqual([1]);
  });
});
