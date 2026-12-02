import { describe, expect, it } from "vitest";
import {
  BOX_INTERVAL_DAYS,
  MAX_BOX,
  dayKey,
  dueTags,
  isDue,
  masteryProgress,
  masteryRatio,
  recordAnswer,
  unseenTags,
  weakestTags,
} from "./mastery";
import type { MasteryMap } from "./mastery";

const DAY_1 = new Date(2026, 0, 10, 15, 30);

describe("dayKey", () => {
  it("liefert das lokale Datum, nicht UTC", () => {
    expect(dayKey(new Date(2026, 0, 1, 0, 30))).toBe("2026-01-01");
    expect(dayKey(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
});

describe("recordAnswer", () => {
  it("legt einen neuen Tag in Box 1 an und zählt ihn", () => {
    const mastery = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    const entry = mastery["wortart.nomen"];
    expect(entry).toBeDefined();
    expect(entry?.seen).toBe(1);
    expect(entry?.correct).toBe(1);
  });

  it("schiebt bei einer richtigen Antwort eine Box hoch", () => {
    let mastery: MasteryMap = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    expect(mastery["wortart.nomen"]?.box).toBe(2);
    mastery = recordAnswer(mastery, ["wortart.nomen"], true, DAY_1);
    expect(mastery["wortart.nomen"]?.box).toBe(3);
  });

  it("fällt bei einem Fehler auf Box 1 zurück", () => {
    let mastery: MasteryMap = {};
    for (let i = 0; i < 4; i += 1) {
      mastery = recordAnswer(mastery, ["wortart.verb"], true, DAY_1);
    }
    expect(mastery["wortart.verb"]?.box).toBe(MAX_BOX);
    mastery = recordAnswer(mastery, ["wortart.verb"], false, DAY_1);
    expect(mastery["wortart.verb"]?.box).toBe(1);
  });

  it("steigt nicht über die höchste Box", () => {
    let mastery: MasteryMap = {};
    for (let i = 0; i < 20; i += 1) {
      mastery = recordAnswer(mastery, ["wortart.verb"], true, DAY_1);
    }
    expect(mastery["wortart.verb"]?.box).toBe(MAX_BOX);
  });

  it("setzt die Fälligkeit nach dem Intervall der neuen Box", () => {
    const mastery = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    const expected = dayKey(new Date(2026, 0, 10 + (BOX_INTERVAL_DAYS[1] ?? 0)));
    expect(mastery["wortart.nomen"]?.dueAt).toBe(expected);
  });

  it("macht einen Tag nach einem Fehler schon morgen wieder fällig", () => {
    let mastery: MasteryMap = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    mastery = recordAnswer(mastery, ["wortart.nomen"], false, DAY_1);
    expect(mastery["wortart.nomen"]?.dueAt).toBe(dayKey(new Date(2026, 0, 11)));
  });

  it("schreibt alle Tags einer Aufgabe fort", () => {
    const mastery = recordAnswer({}, ["wortart.nomen", "wortart.verb"], true, DAY_1);
    expect(Object.keys(mastery).sort()).toEqual(["wortart.nomen", "wortart.verb"]);
  });

  it("lässt die übergebene Karte unverändert", () => {
    const before: MasteryMap = {};
    recordAnswer(before, ["wortart.nomen"], true, DAY_1);
    expect(before).toEqual({});
  });

  it("ignoriert unbekannte Skill-Tags, damit Tippfehler keine Karteileichen anlegen", () => {
    const mastery = recordAnswer({}, ["gibt.es.nicht"], true, DAY_1);
    expect(mastery).toEqual({});
  });
});

describe("isDue und dueTags", () => {
  it("meldet einen Tag am Faelligkeitstag als fällig", () => {
    const mastery = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    const entry = mastery["wortart.nomen"];
    if (!entry) throw new Error("Eintrag fehlt");
    const dueDay = new Date(2026, 0, 10 + (BOX_INTERVAL_DAYS[1] ?? 0));
    expect(isDue(entry, DAY_1)).toBe(false);
    expect(isDue(entry, dueDay)).toBe(true);
  });

  it("liefert nur fällige Tags aus der Auswahl", () => {
    let mastery: MasteryMap = recordAnswer({}, ["wortart.nomen"], false, DAY_1);
    mastery = recordAnswer(mastery, ["wortart.verb"], true, DAY_1);
    const tomorrow = new Date(2026, 0, 11);
    expect(dueTags(mastery, ["wortart.nomen", "wortart.verb"], tomorrow)).toEqual([
      "wortart.nomen",
    ]);
  });
});

describe("unseenTags", () => {
  it("liefert die Tags, die noch nie dran waren", () => {
    const mastery = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    expect(unseenTags(mastery, ["wortart.nomen", "wortart.verb"])).toEqual(["wortart.verb"]);
  });
});

describe("masteryRatio", () => {
  it("ist 0, solange nichts geübt wurde", () => {
    expect(masteryRatio({}, ["wortart.nomen"])).toBe(0);
  });

  it("aggregiert über mehrere Tags", () => {
    let mastery: MasteryMap = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    mastery = recordAnswer(mastery, ["wortart.nomen"], false, DAY_1);
    mastery = recordAnswer(mastery, ["wortart.verb"], true, DAY_1);
    expect(masteryRatio(mastery, ["wortart.nomen", "wortart.verb"])).toBeCloseTo(2 / 3);
  });
});

describe("weakestTags", () => {
  it("nennt die Fehlerschwerpunkte, aber nur bei genug Versuchen", () => {
    let mastery: MasteryMap = {};
    for (let i = 0; i < 6; i += 1) {
      mastery = recordAnswer(mastery, ["wortart.nomen"], false, DAY_1);
    }
    for (let i = 0; i < 6; i += 1) {
      mastery = recordAnswer(mastery, ["wortart.verb"], true, DAY_1);
    }
    mastery = recordAnswer(mastery, ["wortart.adverb"], false, DAY_1);

    const weakest = weakestTags(mastery, { minSeen: 5, limit: 10 });
    expect(weakest.map((entry) => entry.tag)).toEqual(["wortart.nomen", "wortart.verb"]);
    expect(weakest[0]?.errorRate).toBe(1);
  });
});

describe("masteryProgress", () => {
  const TAGS = ["wortart.nomen", "wortart.verb"];

  it("ist 0, solange nichts geübt wurde", () => {
    expect(masteryProgress({}, TAGS)).toBe(0);
  });

  it("zählt nie geübte Tags als nicht beherrscht", () => {
    const mastery = recordAnswer({}, ["wortart.nomen"], true, DAY_1);
    // Nomen steht in Box 2 von 5, Verb gar nicht: (1 + 0) / (2 * 4).
    expect(masteryProgress(mastery, TAGS)).toBeCloseTo(1 / 8);
  });

  it("erreicht 100 Prozent, wenn alle Tags in der höchsten Box stehen", () => {
    let mastery: MasteryMap = {};
    for (const tag of TAGS) {
      for (let i = 0; i < 4; i += 1) {
        mastery = recordAnswer(mastery, [tag], true, DAY_1);
      }
    }
    expect(masteryProgress(mastery, TAGS)).toBe(1);
  });

  it("ist nach einem Fehler wieder auf 100 Prozent zu bringen", () => {
    let mastery: MasteryMap = {};
    for (const tag of TAGS) {
      for (let i = 0; i < 4; i += 1) {
        mastery = recordAnswer(mastery, [tag], true, DAY_1);
      }
    }

    mastery = recordAnswer(mastery, ["wortart.nomen"], false, DAY_1);
    expect(masteryProgress(mastery, TAGS)).toBeLessThan(1);

    // Genau das, was die Trefferquote nicht kann: zurück auf volle Anzeige.
    for (let i = 0; i < 4; i += 1) {
      mastery = recordAnswer(mastery, ["wortart.nomen"], true, DAY_1);
    }
    expect(masteryProgress(mastery, TAGS)).toBe(1);
  });

  it("liefert ohne Tags 0 statt NaN", () => {
    expect(masteryProgress({}, [])).toBe(0);
  });
});
