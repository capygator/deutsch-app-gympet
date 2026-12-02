import { describe, expect, it } from "vitest";
import { exercisesForTopic } from "@/engine/exerciseBank";
import { recordAnswer } from "@/progress/mastery";
import type { MasteryMap } from "@/progress/mastery";
import { mulberry32 } from "./random";
import { TOPICS } from "@/content/topics";
import { DUE_SHARE, selectBossExercises, selectExercises } from "./select";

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

describe("selectBossExercises", () => {
  const ALLE = exercisesForTopic("wortarten");

  it("liefert die gewünschte Anzahl", () => {
    expect(selectBossExercises({ exercises: ALLE, count: 12, random: mulberry32(1) })).toHaveLength(12);
  });

  it("wiederholt keine Aufgabe", () => {
    const gewaehlt = selectBossExercises({ exercises: ALLE, count: 12, random: mulberry32(2) });
    expect(new Set(gewaehlt.map((e) => e.id)).size).toBe(12);
  });

  it("deckt jeden Skill-Tag der Region ab", () => {
    const gewaehlt = selectBossExercises({ exercises: ALLE, count: 12, random: mulberry32(3) });
    const abgedeckt = new Set(gewaehlt.flatMap((e) => e.skillTags));
    for (const tag of TOPICS.wortarten.skillTags) {
      expect(abgedeckt).toContain(tag);
    }
  });

  it("ist im Schnitt schwerer als eine normale Runde", () => {
    const schnitt = (liste: readonly { difficulty: number }[]) =>
      liste.reduce((summe, e) => summe + e.difficulty, 0) / liste.length;

    const boss = selectBossExercises({ exercises: ALLE, count: 12, random: mulberry32(4) });
    expect(schnitt(boss)).toBeGreaterThan(schnitt(ALLE));
  });

  it("ist bei gleichem Seed reproduzierbar", () => {
    const lauf = () =>
      selectBossExercises({ exercises: ALLE, count: 12, random: mulberry32(9) }).map((e) => e.id);
    expect(lauf()).toEqual(lauf());
  });

  it("liefert nie mehr Aufgaben als vorhanden", () => {
    expect(
      selectBossExercises({ exercises: ALLE.slice(0, 5), count: 12, random: mulberry32(1) })
    ).toHaveLength(5);
  });

  it("kommt mit einer leeren Region klar", () => {
    expect(selectBossExercises({ exercises: [], count: 12, random: mulberry32(1) })).toEqual([]);
  });
});
