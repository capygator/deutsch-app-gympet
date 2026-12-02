import { describe, expect, it } from "vitest";
import { exercisesForTopic } from "@/content/bank";
import { recordAnswer } from "@/progress/mastery";
import type { MasteryMap } from "@/progress/mastery";
import { mulberry32 } from "./random";
import { DUE_SHARE, selectExercises } from "./select";

const WORTARTEN = exercisesForTopic("wortarten");
const NOW = new Date(2026, 0, 20);

describe("selectExercises in der ersten Sitzung", () => {
  it("liefert die gewünschte Anzahl", () => {
    const picked = selectExercises({
      exercises: WORTARTEN,
      mastery: {},
      count: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(picked).toHaveLength(8);
  });

  it("fängt leicht an", () => {
    const picked = selectExercises({
      exercises: WORTARTEN,
      mastery: {},
      count: 5,
      now: NOW,
      random: mulberry32(1),
    });
    expect(picked.every((exercise) => exercise.difficulty === 1)).toBe(true);
  });

  it("wiederholt keine Aufgabe", () => {
    const picked = selectExercises({
      exercises: WORTARTEN,
      mastery: {},
      count: 20,
      now: NOW,
      random: mulberry32(2),
    });
    expect(new Set(picked.map((exercise) => exercise.id)).size).toBe(picked.length);
  });

  it("liefert nie mehr Aufgaben als vorhanden", () => {
    const picked = selectExercises({
      exercises: WORTARTEN,
      mastery: {},
      count: 500,
      now: NOW,
      random: mulberry32(3),
    });
    expect(picked).toHaveLength(WORTARTEN.length);
  });

  it("liefert bei count 0 nichts", () => {
    expect(
      selectExercises({ exercises: WORTARTEN, mastery: {}, count: 0, now: NOW })
    ).toEqual([]);
  });
});

describe("selectExercises mit Lernstand", () => {
  it("bevorzugt fällige Tags", () => {
    // Nomen falsch beantwortet: Box 1, morgen wieder fällig.
    let mastery: MasteryMap = recordAnswer({}, ["wortart.nomen"], false, new Date(2026, 0, 19));
    // Alle anderen Tags sind bereits in einer hohen Box und damit nicht fällig.
    for (const tag of [
      "wortart.verb",
      "wortart.artikel",
      "wortart.adjektiv",
      "wortart.praeposition",
      "wortart.konjunktion",
      "wortart.adverb",
      "wortart.pronomen",
    ]) {
      for (let i = 0; i < 4; i += 1) {
        mastery = recordAnswer(mastery, [tag], true, new Date(2026, 0, 19));
      }
    }

    const count = 10;
    const picked = selectExercises({
      exercises: WORTARTEN,
      mastery,
      count,
      now: NOW,
      random: mulberry32(5),
    });

    const withDueTag = picked.filter((exercise) => exercise.skillTags.includes("wortart.nomen"));
    expect(withDueTag.length).toBeGreaterThanOrEqual(Math.round(count * DUE_SHARE));
  });

  it("füllt auf, wenn nichts fällig und alles gesehen ist", () => {
    let mastery: MasteryMap = {};
    for (const exercise of WORTARTEN) {
      mastery = recordAnswer(mastery, exercise.skillTags, true, new Date(2026, 0, 19));
    }
    const picked = selectExercises({
      exercises: WORTARTEN,
      mastery,
      count: 6,
      now: NOW,
      random: mulberry32(6),
    });
    expect(picked).toHaveLength(6);
  });

  it("ist bei gleichem Seed reproduzierbar", () => {
    const run = () =>
      selectExercises({
        exercises: WORTARTEN,
        mastery: {},
        count: 10,
        now: NOW,
        random: mulberry32(99),
      }).map((exercise) => exercise.id);
    expect(run()).toEqual(run());
  });

  it("liefert bei unterschiedlichem Seed eine andere Reihenfolge", () => {
    const ids = (seed: number) =>
      selectExercises({
        exercises: WORTARTEN,
        mastery: {},
        count: 12,
        now: NOW,
        random: mulberry32(seed),
      }).map((exercise) => exercise.id);
    expect(ids(1)).not.toEqual(ids(777));
  });
});
