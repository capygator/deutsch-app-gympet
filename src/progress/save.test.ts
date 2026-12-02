import { describe, expect, it } from "vitest";
import { SLOTS, STARTING_EQUIPMENT } from "@/game/items";
import { TOPICS, TOPIC_IDS } from "@/content/topics";
import {
  HISTORY_LIMIT,
  RUNS_LIMIT,
  SAVE_VERSION,
  appendHistory,
  appendRun,
  createNewSave,
  heroLevel,
  migrateSave,
  recordStreak,
  saveSchema,
} from "./save";
import { cumulativeXpForLevel } from "./xp";

describe("createNewSave", () => {
  it("erfüllt das Schema", () => {
    expect(saveSchema.safeParse(createNewSave()).success).toBe(true);
  });

  it("startet bei 0 XP und Level 1", () => {
    const save = createNewSave();
    expect(save.hero.xp).toBe(0);
    expect(heroLevel(save)).toBe(1);
  });

  it("öffnet genau die Regionen, die von Anfang an offen sein sollen", () => {
    const save = createNewSave();
    for (const topicId of TOPIC_IDS) {
      expect(save.regions[topicId].unlocked).toBe(TOPICS[topicId].openFromStart);
      expect(save.regions[topicId].bossCleared).toBe(false);
    }
  });

  it("gibt die Startausrüstung und legt sie ins Inventar", () => {
    const save = createNewSave();
    for (const slot of SLOTS) {
      expect(save.hero.equipped[slot]).toBe(STARTING_EQUIPMENT[slot]);
    }
    expect(save.inventory).toContain("ruestung-leinen");
  });

  it("übernimmt einen Heldennamen", () => {
    expect(createNewSave({ heroName: "Finn" }).hero.name).toBe("Finn");
  });
});

describe("heroLevel", () => {
  it("leitet das Level immer aus den XP ab", () => {
    const save = createNewSave();
    save.hero.xp = cumulativeXpForLevel(7);
    expect(heroLevel(save)).toBe(7);
  });

  it("ignoriert ein manipuliertes Level-Feld im Spielstand", () => {
    const tampered = { ...createNewSave(), hero: { ...createNewSave().hero, level: 99, xp: 0 } };
    const result = migrateSave(tampered);
    expect(heroLevel(result.save)).toBe(1);
  });
});

describe("migrateSave", () => {
  it("nimmt einen gültigen Spielstand unverändert an", () => {
    const result = migrateSave(createNewSave({ heroName: "Finn" }));
    expect(result.outcome).toBe("ok");
    expect(result.save.hero.name).toBe("Finn");
  });

  it("repariert einen Spielstand mit fehlendem Feld statt ihn zu verwerfen", () => {
    const broken: Record<string, unknown> = { ...createNewSave({ heroName: "Finn" }) };
    delete broken.streak;
    const result = migrateSave(broken);
    expect(result.outcome).toBe("repaired");
    expect(result.save.hero.name).toBe("Finn");
    expect(result.save.streak.current).toBe(0);
  });

  it("hebt einen Spielstand ohne Versionsangabe auf die aktuelle Version", () => {
    const old = { ...createNewSave({ heroName: "Finn" }), version: undefined };
    const result = migrateSave(old);
    expect(result.outcome).toBe("repaired");
    expect(result.save.version).toBe(SAVE_VERSION);
    expect(result.save.hero.name).toBe("Finn");
  });

  it("ergänzt eine fehlende Region", () => {
    const save = createNewSave();
    const regions: Record<string, unknown> = { ...save.regions };
    delete regions.passiv;
    const result = migrateSave({ ...save, regions });
    expect(result.outcome).toBe("repaired");
    expect(result.save.regions.passiv.unlocked).toBe(false);
  });

  it("wirft kaputte Mastery-Einträge weg und behält den Rest", () => {
    const save = createNewSave();
    const result = migrateSave({
      ...save,
      hero: { ...save.hero, xp: 500 },
      mastery: {
        "wortart.nomen": { box: 2, dueAt: "2026-01-12", seen: 3, correct: 2 },
        "wortart.verb": { box: 99, dueAt: "kein Datum", seen: -1, correct: 7 },
      },
    });
    expect(result.outcome).toBe("repaired");
    expect(Object.keys(result.save.mastery)).toEqual(["wortart.nomen"]);
    expect(result.save.hero.xp).toBe(500);
  });

  it("entfernt unbekannte Items aus Inventar und Ausrüstung", () => {
    const save = createNewSave();
    const result = migrateSave({
      ...save,
      inventory: ["ruestung-leinen", "cheat-item-9000"],
      hero: { ...save.hero, equipped: { ...save.hero.equipped, waffe: "cheat-item-9000" } },
    });
    expect(result.save.inventory).toEqual(["ruestung-leinen"]);
    expect(result.save.hero.equipped.waffe).toBeNull();
  });

  it("fängt mit einem frischen Spielstand an, wenn nichts zu retten ist", () => {
    for (const garbage of [null, undefined, 42, "kaputt", [], { nur: "müll" }]) {
      const result = migrateSave(garbage);
      expect(result.outcome).toBe("fresh");
      expect(saveSchema.safeParse(result.save).success).toBe(true);
    }
  });
});

describe("appendHistory", () => {
  const entry = {
    at: "2026-01-20T10:00:00.000Z",
    topicId: "wortarten" as const,
    skillTags: ["wortart.nomen"],
    correct: true,
    ms: 4200,
  };

  it("hängt einen Eintrag an", () => {
    const save = appendHistory(createNewSave(), entry);
    expect(save.history).toHaveLength(1);
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const before = createNewSave();
    appendHistory(before, entry);
    expect(before.history).toHaveLength(0);
  });

  it("begrenzt die Historie und behält die neuesten Einträge", () => {
    let save = createNewSave();
    save = {
      ...save,
      history: Array.from({ length: HISTORY_LIMIT }, (_, index) => ({
        ...entry,
        ms: index,
      })),
    };
    save = appendHistory(save, { ...entry, ms: 999_999 });
    expect(save.history).toHaveLength(HISTORY_LIMIT);
    expect(save.history[0]?.ms).toBe(1);
    expect(save.history.at(-1)?.ms).toBe(999_999);
  });
});

describe("recordStreak", () => {
  it("startet die Serie am ersten Spieltag", () => {
    const save = recordStreak(createNewSave(), new Date(2026, 0, 20));
    expect(save.streak).toEqual({ current: 1, lastPlayedDay: "2026-01-20" });
  });

  it("zählt am selben Tag nicht weiter", () => {
    let save = recordStreak(createNewSave(), new Date(2026, 0, 20, 9));
    save = recordStreak(save, new Date(2026, 0, 20, 18));
    expect(save.streak.current).toBe(1);
  });

  it("zählt am Folgetag weiter", () => {
    let save = recordStreak(createNewSave(), new Date(2026, 0, 20));
    save = recordStreak(save, new Date(2026, 0, 21));
    expect(save.streak.current).toBe(2);
  });

  it("beginnt nach einer Pause neu", () => {
    let save = recordStreak(createNewSave(), new Date(2026, 0, 20));
    save = recordStreak(save, new Date(2026, 0, 23));
    expect(save.streak.current).toBe(1);
  });

  it("zählt über die Monatsgrenze weiter", () => {
    let save = recordStreak(createNewSave(), new Date(2026, 0, 31));
    save = recordStreak(save, new Date(2026, 1, 1));
    expect(save.streak.current).toBe(2);
  });

  it("zählt über die Jahresgrenze weiter", () => {
    let save = recordStreak(createNewSave(), new Date(2026, 11, 31));
    save = recordStreak(save, new Date(2027, 0, 1));
    expect(save.streak.current).toBe(2);
  });
});

describe("appendRun", () => {
  const lauf = {
    at: "2026-12-02T17:00:00.000Z",
    topicId: "wortarten" as const,
    points: 6,
    total: 8,
  };

  it("hängt einen Lauf an", () => {
    const save = appendRun(createNewSave(), lauf);
    expect(save.runs).toEqual([lauf]);
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const before = createNewSave();
    appendRun(before, lauf);
    expect(before.runs).toHaveLength(0);
  });

  it("begrenzt die Liste und behält die neuesten Läufe", () => {
    let save = createNewSave();
    save = {
      ...save,
      runs: Array.from({ length: RUNS_LIMIT }, (_, index) => ({ ...lauf, points: index % 9 })),
    };
    save = appendRun(save, { ...lauf, points: 8 });

    expect(save.runs).toHaveLength(RUNS_LIMIT);
    expect(save.runs.at(-1)?.points).toBe(8);
    expect(save.runs[0]?.points).toBe(1);
  });
});

describe("Spielstand ohne questClaimedDay", () => {
  it("wird repariert und gilt als noch nie abgeholt", () => {
    const alt: Record<string, unknown> = { ...createNewSave({ heroName: "Finn" }) };
    delete alt.questClaimedDay;

    const result = migrateSave(alt);

    expect(result.outcome).toBe("repaired");
    expect(result.save.questClaimedDay).toBeNull();
    expect(result.save.hero.name).toBe("Finn");
  });
});

describe("Spielstand ohne runs", () => {
  it("wird repariert statt verworfen", () => {
    const alt: Record<string, unknown> = { ...createNewSave({ heroName: "Finn" }) };
    alt.hero = { ...createNewSave().hero, name: "Finn", xp: 4711 };
    delete alt.runs;

    const result = migrateSave(alt);

    expect(result.outcome).toBe("repaired");
    expect(result.save.runs).toEqual([]);
    expect(result.save.hero.xp).toBe(4711);
    expect(result.save.hero.name).toBe("Finn");
  });

  it("wirft unbrauchbare Laufeinträge weg und behält den Rest", () => {
    const save = createNewSave();
    const result = migrateSave({
      ...save,
      runs: [
        { at: "2026-12-02T17:00:00.000Z", topicId: "wortarten", points: 6, total: 8 },
        { at: "", topicId: "gibt-es-nicht", points: -3, total: 0 },
      ],
    });

    expect(result.outcome).toBe("repaired");
    expect(result.save.runs).toHaveLength(1);
    expect(result.save.runs[0]?.points).toBe(6);
  });
});

describe("Ton-Einstellung", () => {
  it("ist bei einem neuen Spielstand an", () => {
    expect(createNewSave().settings.sound).toBe(true);
  });

  it("lädt einen Spielstand ohne settings unbeanstandet, mit Ton an", () => {
    const alt: Record<string, unknown> = { ...createNewSave({ heroName: "Finn" }) };
    delete alt.settings;

    const result = migrateSave(alt);

    // "ok", nicht "repaired": So ein Spielstand ist nicht beschädigt, er ist
    // nur älter als die Einstellung. Eine Reparaturmeldung wäre eine Lüge.
    expect(result.outcome).toBe("ok");
    expect(result.save.settings.sound).toBe(true);
    expect(result.save.hero.name).toBe("Finn");
  });

  it("behält einen abgeschalteten Ton über das Laden hinweg", () => {
    const aus = { ...createNewSave(), settings: { sound: false } };

    expect(migrateSave(aus).save.settings.sound).toBe(false);
  });
});
