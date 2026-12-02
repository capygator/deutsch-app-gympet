import { describe, expect, it } from "vitest";
import { createNewSave } from "./save";
import type { HistoryEntry, Save } from "./save";
import { activeDays, dailyActivity, topicSummary, totalLearningMs, weakSpots } from "./parentReport";

const NOW = new Date(2026, 11, 2, 18, 0);

function antwort(tagVersatz: number, correct: boolean, ms: number, tags: string[] = ["wortart.nomen"]): HistoryEntry {
  const at = new Date(2026, 11, 2 + tagVersatz, 12, 0);
  return { at: at.toISOString(), topicId: "wortarten", skillTags: tags, correct, ms };
}

function saveMit(history: HistoryEntry[], anpassen: (save: Save) => void = () => {}): Save {
  const save = createNewSave();
  save.history = history;
  anpassen(save);
  return save;
}

describe("dailyActivity", () => {
  it("liefert für jeden Tag einen Eintrag, auch für leere", () => {
    const tage = dailyActivity(saveMit([antwort(0, true, 5000)]), 14, NOW);
    expect(tage).toHaveLength(14);
    expect(tage.filter((t) => t.answers === 0)).toHaveLength(13);
  });

  it("sortiert von alt nach neu", () => {
    const tage = dailyActivity(saveMit([]), 5, NOW);
    expect(tage[0]?.day).toBe("2026-11-28");
    expect(tage.at(-1)?.day).toBe("2026-12-02");
  });

  it("zählt Antworten und Zeit je Tag", () => {
    const save = saveMit([
      antwort(0, true, 4000),
      antwort(0, false, 6000),
      antwort(-1, true, 3000),
    ]);
    const tage = dailyActivity(save, 3, NOW);

    expect(tage.at(-1)).toMatchObject({ day: "2026-12-02", answers: 2, ms: 10000 });
    expect(tage.at(-2)).toMatchObject({ day: "2026-12-01", answers: 1, ms: 3000 });
  });

  it("lässt Antworten außerhalb des Zeitraums weg", () => {
    const tage = dailyActivity(saveMit([antwort(-30, true, 9000)]), 14, NOW);
    expect(tage.reduce((summe, tag) => summe + tag.answers, 0)).toBe(0);
  });

  it("überspringt unlesbare Zeitstempel", () => {
    const save = saveMit([antwort(0, true, 1000), { ...antwort(0, true, 1000), at: "kaputt" }]);
    const tage = dailyActivity(save, 3, NOW);
    expect(tage.at(-1)?.answers).toBe(1);
  });
});

describe("topicSummary", () => {
  it("meldet für ein ungeübtes Thema nur Nullen", () => {
    const zusammen = topicSummary(createNewSave(), "kasus");
    expect(zusammen).toMatchObject({ answers: 0, correct: 0, accuracy: 0, rounds: 0, best: 0 });
  });

  it("zählt Antworten und Treffer des Themas", () => {
    const save = saveMit([antwort(0, true, 1000), antwort(0, false, 1000), antwort(0, true, 1000)]);
    const zusammen = topicSummary(save, "wortarten");

    expect(zusammen.answers).toBe(3);
    expect(zusammen.correct).toBe(2);
    expect(zusammen.accuracy).toBeCloseTo(2 / 3);
  });

  it("zählt nur Antworten des gefragten Themas", () => {
    const save = saveMit([
      antwort(0, true, 1000),
      { ...antwort(0, true, 1000), topicId: "kasus", skillTags: ["kasus.dativ"] },
    ]);
    expect(topicSummary(save, "wortarten").answers).toBe(1);
    expect(topicSummary(save, "kasus").answers).toBe(1);
  });

  it("übernimmt Runden, Rekord und Boss-Stand", () => {
    const save = saveMit([], (s) => {
      s.runs = [
        { at: NOW.toISOString(), topicId: "wortarten", points: 6, total: 8 },
        { at: NOW.toISOString(), topicId: "wortarten", points: 8, total: 8 },
      ];
      s.regions.wortarten.bossCleared = true;
    });
    const zusammen = topicSummary(save, "wortarten");

    expect(zusammen.rounds).toBe(2);
    expect(zusammen.best).toBe(8);
    expect(zusammen.bossCleared).toBe(true);
  });
});

describe("weakSpots", () => {
  it("nennt nichts ohne genug Versuche", () => {
    const save = saveMit([], (s) => {
      s.mastery = { "wortart.nomen": { box: 1, dueAt: "2026-12-03", seen: 2, correct: 0 } };
    });
    expect(weakSpots(save)).toEqual([]);
  });

  it("nennt Fehlerschwerpunkte mit Klartext und Quote", () => {
    const save = saveMit([], (s) => {
      s.mastery = {
        "wortart.praeposition": { box: 1, dueAt: "2026-12-03", seen: 10, correct: 3 },
        "wortart.verb": { box: 2, dueAt: "2026-12-05", seen: 10, correct: 6 },
      };
    });

    const schwach = weakSpots(save);
    expect(schwach[0]).toMatchObject({ label: "Präposition", seen: 10 });
    expect(schwach[0]?.errorRate).toBeCloseTo(0.7);
    expect(schwach.map((eintrag) => eintrag.label)).toEqual(["Präposition", "Verb"]);
  });

  it("sortiert aus, was gut genug sitzt", () => {
    const save = saveMit([], (s) => {
      s.mastery = {
        "wortart.praeposition": { box: 1, dueAt: "2026-12-03", seen: 10, correct: 3 },
        "wortart.nomen": { box: 4, dueAt: "2026-12-10", seen: 10, correct: 9 },
      };
    });

    // 10 Prozent Fehler sind kein Schwerpunkt - sonst wird die Liste zur
    // Rangliste und begräbt das eigentliche Problem.
    expect(weakSpots(save).map((eintrag) => eintrag.label)).toEqual(["Präposition"]);
  });

  it("liefert eine leere Liste, wenn alles sitzt", () => {
    const save = saveMit([], (s) => {
      s.mastery = {
        "wortart.nomen": { box: 5, dueAt: "2026-12-20", seen: 20, correct: 19 },
      };
    });
    expect(weakSpots(save)).toEqual([]);
  });

  it("begrenzt die Liste", () => {
    const save = saveMit([], (s) => {
      s.mastery = Object.fromEntries(
        ["wortart.nomen", "wortart.verb", "wortart.artikel"].map((tag) => [
          tag,
          { box: 1 as const, dueAt: "2026-12-03", seen: 10, correct: 1 },
        ])
      );
    });
    expect(weakSpots(save, 2)).toHaveLength(2);
  });
});

describe("totalLearningMs und activeDays", () => {
  it("summiert die Bearbeitungszeit", () => {
    expect(totalLearningMs(saveMit([antwort(0, true, 4000), antwort(-1, true, 6000)]))).toBe(10000);
  });

  it("zählt die Tage, an denen geübt wurde", () => {
    const save = saveMit([antwort(0, true, 1000), antwort(0, true, 1000), antwort(-3, true, 1000)]);
    expect(activeDays(save)).toBe(2);
  });

  it("ist bei leerem Spielstand 0", () => {
    expect(totalLearningMs(createNewSave())).toBe(0);
    expect(activeDays(createNewSave())).toBe(0);
  });
});
