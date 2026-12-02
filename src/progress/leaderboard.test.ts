import { describe, expect, it } from "vitest";
import { createNewSave } from "./save";
import type { Run, Save } from "./save";
import { bestRuns, personalBest, roundsPlayed, totalPoints } from "./leaderboard";

function lauf(points: number, at: string, topicId: Run["topicId"] = "wortarten"): Run {
  return { at, topicId, points, total: 8 };
}

function saveMit(runs: Run[]): Save {
  return { ...createNewSave(), runs };
}

describe("bestRuns", () => {
  it("sortiert nach Punkten absteigend", () => {
    const save = saveMit([
      lauf(5, "2026-12-01T10:00:00.000Z"),
      lauf(8, "2026-12-01T11:00:00.000Z"),
      lauf(6, "2026-12-01T12:00:00.000Z"),
    ]);
    expect(bestRuns(save, "wortarten").map((r) => r.points)).toEqual([8, 6, 5]);
  });

  it("stellt bei Gleichstand den neueren Lauf nach vorn", () => {
    const save = saveMit([
      lauf(7, "2026-12-01T10:00:00.000Z"),
      lauf(7, "2026-12-02T10:00:00.000Z"),
    ]);
    expect(bestRuns(save, "wortarten").map((r) => r.at)).toEqual([
      "2026-12-02T10:00:00.000Z",
      "2026-12-01T10:00:00.000Z",
    ]);
  });

  it("liefert nur Läufe der gefragten Region", () => {
    const save = saveMit([
      lauf(8, "2026-12-01T10:00:00.000Z", "wortarten"),
      lauf(4, "2026-12-01T11:00:00.000Z", "kasus"),
    ]);
    expect(bestRuns(save, "kasus").map((r) => r.points)).toEqual([4]);
  });

  it("begrenzt auf die gewünschte Anzahl", () => {
    const save = saveMit(
      Array.from({ length: 25 }, (_, i) => lauf(i % 9, `2026-12-01T${String(i).padStart(2, "0")}:00:00.000Z`))
    );
    expect(bestRuns(save, "wortarten", 10)).toHaveLength(10);
  });

  it("liefert für eine nie gespielte Region nichts", () => {
    expect(bestRuns(createNewSave(), "passiv")).toEqual([]);
  });

  it("lässt die Laufliste unverändert", () => {
    const runs = [lauf(5, "2026-12-01T10:00:00.000Z"), lauf(8, "2026-12-01T11:00:00.000Z")];
    bestRuns(saveMit(runs), "wortarten");
    expect(runs.map((r) => r.points)).toEqual([5, 8]);
  });
});

describe("personalBest", () => {
  it("nennt die höchste Punktzahl der Region", () => {
    const save = saveMit([lauf(5, "2026-12-01T10:00:00.000Z"), lauf(7, "2026-12-01T11:00:00.000Z")]);
    expect(personalBest(save, "wortarten")).toBe(7);
  });

  it("ist 0 für eine nie gespielte Region", () => {
    expect(personalBest(createNewSave(), "wortarten")).toBe(0);
  });
});

describe("roundsPlayed", () => {
  it("zählt alle Runden", () => {
    const save = saveMit([
      lauf(5, "2026-12-01T10:00:00.000Z", "wortarten"),
      lauf(6, "2026-12-01T11:00:00.000Z", "kasus"),
    ]);
    expect(roundsPlayed(save)).toBe(2);
  });

  it("zählt die Runden einer Region", () => {
    const save = saveMit([
      lauf(5, "2026-12-01T10:00:00.000Z", "wortarten"),
      lauf(6, "2026-12-01T11:00:00.000Z", "kasus"),
    ]);
    expect(roundsPlayed(save, "wortarten")).toBe(1);
    expect(roundsPlayed(save, "passiv")).toBe(0);
  });
});

describe("totalPoints", () => {
  it("summiert über alle Regionen", () => {
    const save = saveMit([
      lauf(5, "2026-12-01T10:00:00.000Z", "wortarten"),
      lauf(6, "2026-12-01T11:00:00.000Z", "kasus"),
      lauf(8, "2026-12-01T12:00:00.000Z", "wortarten"),
    ]);
    expect(totalPoints(save)).toBe(19);
  });

  it("ist 0 ohne gespielte Runde", () => {
    expect(totalPoints(createNewSave())).toBe(0);
  });
});
