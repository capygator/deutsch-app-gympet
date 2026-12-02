import { describe, expect, it } from "vitest";
import { exerciseById } from "@/engine/exerciseBank";
import type { Exercise } from "@/content/schema";
import {
  applyAnswer,
  checkParentPin,
  completeRound,
  equipItem,
  hasParentPin,
  setHeroName,
  setPalette,
  setParentPin,
  toggleSound,
} from "./actions";
import { bestRuns, personalBest, totalPoints } from "./leaderboard";
import { mulberry32 } from "@/engine/random";
import { LOOT_ITEMS } from "@/game/items";
import { LEERE_TRUHE_XP } from "@/game/rewards";
import { createNewSave, heroLevel } from "./save";
import { MAX_LEVEL, cumulativeXpForLevel, xpForAnswer } from "./xp";

const NOW = new Date(2026, 0, 20, 17, 0);

function exercise(id: string): Exercise {
  const found = exerciseById(id);
  if (!found) throw new Error(`Testaufgabe ${id} fehlt`);
  return found;
}

const NOMEN_AUFGABE = exercise("wortarten-001");

describe("applyAnswer bei einer richtigen Antwort", () => {
  it("schreibt XP nach Combo gut", () => {
    const { save, effect } = applyAnswer(createNewSave(), {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 3,
      ms: 3000,
      now: NOW,
    });
    expect(effect.xpGained).toBe(xpForAnswer(3));
    expect(save.hero.xp).toBe(xpForAnswer(3));
  });

  it("schreibt den Lernstand der Skill-Tags fort", () => {
    const { save } = applyAnswer(createNewSave(), {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 3000,
      now: NOW,
    });
    expect(save.mastery["wortart.nomen"]?.box).toBe(2);
    expect(save.mastery["wortart.nomen"]?.correct).toBe(1);
  });

  it("hängt einen Historieneintrag mit Dauer an", () => {
    const { save } = applyAnswer(createNewSave(), {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 4200,
      now: NOW,
    });
    expect(save.history).toHaveLength(1);
    expect(save.history[0]).toMatchObject({
      topicId: "wortarten",
      correct: true,
      ms: 4200,
    });
  });

  it("startet die Tagesserie", () => {
    const { save } = applyAnswer(createNewSave(), {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });
    expect(save.streak).toEqual({ current: 1, lastPlayedDay: "2026-01-20" });
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const before = createNewSave();
    applyAnswer(before, {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });
    expect(before.hero.xp).toBe(0);
    expect(before.history).toHaveLength(0);
    expect(before.mastery).toEqual({});
  });
});

describe("applyAnswer bei einer falschen Antwort", () => {
  it("gibt keine XP, zählt aber den Versuch", () => {
    const { save, effect } = applyAnswer(createNewSave(), {
      exercise: NOMEN_AUFGABE,
      correct: false,
      comboStreak: 0,
      ms: 9000,
      now: NOW,
    });
    expect(effect.xpGained).toBe(0);
    expect(save.hero.xp).toBe(0);
    expect(save.mastery["wortart.nomen"]?.seen).toBe(1);
    expect(save.mastery["wortart.nomen"]?.correct).toBe(0);
    expect(save.history).toHaveLength(1);
  });
});

describe("applyAnswer beim Levelaufstieg", () => {
  it("meldet das Level-Up und schaltet das Item frei", () => {
    const start = createNewSave();
    // Eine XP unter Level 3, dem Level des Holzschwerts.
    start.hero.xp = cumulativeXpForLevel(3) - 1;

    const { save, effect } = applyAnswer(start, {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });

    expect(effect.levelsGained).toBeGreaterThanOrEqual(1);
    expect(effect.newLevel).toBeGreaterThanOrEqual(3);
    expect(effect.unlocked.map((item) => item.id)).toContain("waffe-holzschwert");
    expect(save.inventory).toContain("waffe-holzschwert");
  });

  it("schaltet beim Übertritt in Level 6 die Lederrüstung frei", () => {
    const start = createNewSave();
    start.hero.xp = cumulativeXpForLevel(6) - 1;

    const { effect } = applyAnswer(start, {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 6,
      ms: 1000,
      now: NOW,
    });

    expect(effect.newLevel).toBe(6);
    expect(effect.levelsGained).toBe(1);
    expect(effect.unlocked.map((item) => item.id)).toEqual(["ruestung-leder"]);
  });

  it("kann mit einem einzelnen Treffer kein Level überspringen", () => {
    // Größte XP-Gutschrift für eine Antwort ist xpForAnswer(6).
    const maxGain = xpForAnswer(6);
    for (let level = 1; level + 2 <= MAX_LEVEL; level += 1) {
      const twoLevelsAhead = cumulativeXpForLevel(level + 2) - cumulativeXpForLevel(level);
      expect(twoLevelsAhead).toBeGreaterThan(maxGain);
    }
  });

  it("legt ein neues Item sofort an, wenn der Slot leer ist", () => {
    const start = createNewSave();
    start.hero.xp = cumulativeXpForLevel(3) - 1;
    const { save } = applyAnswer(start, {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });
    expect(save.hero.equipped.waffe).toBe("waffe-holzschwert");
  });

  it("tauscht Rüstung nur gegen eine höhere Stufe", () => {
    const start = createNewSave();
    start.hero.xp = cumulativeXpForLevel(6) - 1;
    const { save } = applyAnswer(start, {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });
    expect(save.hero.equipped.ruestung).toBe("ruestung-leder");
    expect(heroLevel(save)).toBe(6);
  });

  it("stuft eine bereits getragene höhere Rüstung nicht zurück", () => {
    const start = createNewSave();
    start.hero.equipped.ruestung = "ruestung-kette";
    start.inventory = [...start.inventory, "ruestung-kette"];
    start.hero.xp = cumulativeXpForLevel(6) - 1;
    const { save } = applyAnswer(start, {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });
    expect(save.hero.equipped.ruestung).toBe("ruestung-kette");
    expect(save.inventory).toContain("ruestung-leder");
  });

  it("meldet ohne Levelaufstieg keine Freischaltung", () => {
    const { effect } = applyAnswer(createNewSave(), {
      exercise: NOMEN_AUFGABE,
      correct: true,
      comboStreak: 1,
      ms: 1000,
      now: NOW,
    });
    expect(effect.unlocked).toEqual([]);
  });
});

describe("equipItem", () => {
  it("legt ein Item aus dem Inventar an", () => {
    const start = { ...createNewSave() };
    start.inventory = [...start.inventory, "waffe-holzschwert"];
    const save = equipItem(start, "waffe", "waffe-holzschwert");
    expect(save.hero.equipped.waffe).toBe("waffe-holzschwert");
  });

  it("verweigert ein Item, das nicht im Inventar ist", () => {
    const save = equipItem(createNewSave(), "waffe", "waffe-holzschwert");
    expect(save.hero.equipped.waffe).toBeNull();
  });

  it("verweigert ein Item im falschen Slot", () => {
    const start = { ...createNewSave() };
    start.inventory = [...start.inventory, "waffe-holzschwert"];
    const save = equipItem(start, "helm", "waffe-holzschwert");
    expect(save.hero.equipped.helm).toBeNull();
  });

  it("legt ein Item ab", () => {
    const save = equipItem(createNewSave(), "ruestung", null);
    expect(save.hero.equipped.ruestung).toBeNull();
  });
});

describe("setPalette und setHeroName", () => {
  it("wechselt die Farbpalette", () => {
    expect(setPalette(createNewSave(), "glut").hero.palette).toBe("glut");
  });

  it("ignoriert eine unbekannte Palette", () => {
    expect(setPalette(createNewSave(), "gibt-es-nicht").hero.palette).toBe("stahl");
  });

  it("setzt den Heldennamen und schneidet ihn auf 20 Zeichen", () => {
    expect(setHeroName(createNewSave(), "  Finn  ").hero.name).toBe("Finn");
    expect(setHeroName(createNewSave(), "F".repeat(50)).hero.name).toHaveLength(20);
  });

  it("ignoriert einen leeren Namen", () => {
    expect(setHeroName(createNewSave({ heroName: "Finn" }), "   ").hero.name).toBe("Finn");
  });
});

describe("completeRound", () => {
  it("schaltet ab 6 von 8 die nächste Region frei", () => {
    const { save, effect } = completeRound(createNewSave(), {
      topicId: "kasus",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });

    expect(effect.cleared).toBe(true);
    expect(effect.perfect).toBe(false);
    expect(effect.unlockedTopicId).toBe("zeitformen");
    expect(save.regions.zeitformen.unlocked).toBe(true);
  });

  it("schaltet bei 5 von 8 nichts frei", () => {
    const { save, effect } = completeRound(createNewSave(), {
      topicId: "kasus",
      correct: 5,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });

    expect(effect.cleared).toBe(false);
    expect(effect.unlockedTopicId).toBeNull();
    expect(save.regions.zeitformen.unlocked).toBe(false);
  });

  it("meldet eine fehlerfreie Runde zusätzlich als perfekt", () => {
    const { effect } = completeRound(createNewSave(), {
      topicId: "kasus",
      correct: 8,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });

    expect(effect.cleared).toBe(true);
    expect(effect.perfect).toBe(true);
  });

  it("hält die Schwelle unabhängig von der Rundenlänge", () => {
    // 3 von 4 liegt über der Schwelle, 2 von 4 darunter.
    expect(completeRound(createNewSave(), { topicId: "kasus", correct: 3, total: 4, now: NOW, random: mulberry32(1) }).effect.cleared).toBe(true);
    expect(completeRound(createNewSave(), { topicId: "kasus", correct: 2, total: 4, now: NOW, random: mulberry32(1) }).effect.cleared).toBe(false);
  });

  it("merkt sich das beste Rundenergebnis", () => {
    let save = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    }).save;
    expect(save.regions.wortarten.bestScore).toBeCloseTo(0.75);

    save = completeRound(save, { topicId: "wortarten", correct: 8, total: 8, now: NOW, random: mulberry32(1) }).save;
    expect(save.regions.wortarten.bestScore).toBe(1);
  });

  it("verschlechtert das beste Ergebnis nicht", () => {
    let save = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 8,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    }).save;
    save = completeRound(save, { topicId: "wortarten", correct: 2, total: 8, now: NOW, random: mulberry32(1) }).save;
    expect(save.regions.wortarten.bestScore).toBe(1);
  });

  it("meldet eine bereits offene Region nicht noch einmal", () => {
    const erste = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 8,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(erste.effect.unlockedTopicId).toBe("kasus");

    const zweite = completeRound(erste.save, { topicId: "wortarten", correct: 8, total: 8, now: NOW, random: mulberry32(1) });
    expect(zweite.effect.cleared).toBe(true);
    expect(zweite.effect.unlockedTopicId).toBeNull();
  });

  it("öffnet aus der ersten Region heraus die zweite", () => {
    const save = createNewSave();
    expect(save.regions.kasus.unlocked).toBe(false);

    const { save: danach } = completeRound(save, {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(danach.regions.kasus.unlocked).toBe(true);
  });

  it("hat nach der letzten Region nichts mehr freizuschalten", () => {
    const { effect } = completeRound(createNewSave(), {
      topicId: "passiv",
      correct: 8,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(effect.unlockedTopicId).toBeNull();
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const before = createNewSave();
    completeRound(before, { topicId: "kasus", correct: 8, total: 8, now: NOW, random: mulberry32(1) });
    expect(before.regions.zeitformen.unlocked).toBe(false);
    expect(before.regions.kasus.bestScore).toBe(0);
  });

  it("kommt mit einer leeren Runde klar", () => {
    const { save, effect } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 0,
      total: 0,
      now: NOW,
      random: mulberry32(1),
    });
    expect(effect.cleared).toBe(false);
    expect(save.regions.wortarten.bestScore).toBe(0);
  });
});

describe("completeRound schreibt die Runde fort", () => {
  it("hängt genau einen Lauf an", () => {
    const { save } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });

    expect(save.runs).toHaveLength(1);
    expect(save.runs[0]).toEqual({
      at: NOW.toISOString(),
      topicId: "wortarten",
      points: 6,
      total: 8,
    });
  });

  it("meldet die Punkte der Runde", () => {
    const { effect } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(effect.points).toBe(6);
  });

  it("hängt bei einer leeren Runde keinen Lauf an", () => {
    const { save } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 0,
      total: 0,
      now: NOW,
      random: mulberry32(1),
    });
    expect(save.runs).toEqual([]);
  });

  it("zählt die Punkte in die Gesamtwertung", () => {
    let save = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    }).save;
    save = completeRound(save, { topicId: "wortarten", correct: 8, total: 8, now: NOW, random: mulberry32(1) }).save;

    expect(totalPoints(save)).toBe(14);
    expect(personalBest(save, "wortarten")).toBe(8);
    expect(bestRuns(save, "wortarten").map((run) => run.points)).toEqual([8, 6]);
  });
});

describe("completeRound und der Rekord", () => {
  it("feiert den ersten Lauf einer Region nicht als Rekord", () => {
    const { effect } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 3,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(effect.isRecord).toBe(false);
  });

  it("meldet einen besseren zweiten Lauf als Rekord", () => {
    const erste = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 3,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    const zweite = completeRound(erste.save, {
      topicId: "wortarten",
      correct: 7,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(zweite.effect.isRecord).toBe(true);
  });

  it("meldet einen gleich guten Lauf nicht als Rekord", () => {
    const erste = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 7,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    const zweite = completeRound(erste.save, {
      topicId: "wortarten",
      correct: 7,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    });
    expect(zweite.effect.isRecord).toBe(false);
  });

  it("wertet Rekorde je Region getrennt", () => {
    const save = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 8,
      total: 8,
      now: NOW,
      random: mulberry32(1),
    }).save;

    // Erster Lauf in einer anderen Region: kein Rekord, trotz weniger Punkten.
    const kasus = completeRound(save, { topicId: "kasus", correct: 2, total: 8, now: NOW, random: mulberry32(1) });
    expect(kasus.effect.isRecord).toBe(false);
  });
});

describe("completeRound und die Truhe", () => {
  it("legt ein Fundstück ins Inventar", () => {
    const vorher = createNewSave();
    const { save, effect } = completeRound(vorher, {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(5),
    });

    expect(effect.loot?.item).not.toBeNull();
    const fund = effect.loot?.item;
    if (!fund) throw new Error("kein Fund");
    expect(save.inventory).toContain(fund.id);
    expect(vorher.inventory).not.toContain(fund.id);
  });

  it("legt das Fundstück an, wenn der Slot leer ist", () => {
    const { save, effect } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(5),
    });

    const fund = effect.loot?.item;
    if (!fund) throw new Error("kein Fund");
    expect(save.hero.equipped[fund.slot]).toBe(fund.id);
  });

  it("verdrängt kein bereits getragenes Teil", () => {
    const start = createNewSave();
    start.inventory = [...start.inventory, "helm-eisenhelm"];
    start.hero.equipped.helm = "helm-eisenhelm";

    let save = start;
    for (let i = 0; i < 25; i += 1) {
      save = completeRound(save, {
        topicId: "wortarten",
        correct: 6,
        total: 8,
        now: NOW,
        random: mulberry32(i + 1),
      }).save;
    }

    expect(save.hero.equipped.helm).toBe("helm-eisenhelm");
  });

  it("gibt XP statt eines Fundes, wenn alles gefunden ist", () => {
    const voll = createNewSave();
    voll.inventory = [...voll.inventory, ...LOOT_ITEMS.map((item) => item.id)];
    const xpVorher = voll.hero.xp;

    const { save, effect } = completeRound(voll, {
      topicId: "wortarten",
      correct: 6,
      total: 8,
      now: NOW,
      random: mulberry32(9),
    });

    expect(effect.loot?.item).toBeNull();
    expect(effect.loot?.xpBonus).toBe(LEERE_TRUHE_XP);
    expect(save.hero.xp).toBe(xpVorher + LEERE_TRUHE_XP);
  });

  it("öffnet auch nach einer verlorenen Runde eine Truhe", () => {
    const { effect } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 2,
      total: 8,
      now: NOW,
      random: mulberry32(5),
    });
    expect(effect.cleared).toBe(false);
    expect(effect.loot).not.toBeNull();
  });

  it("öffnet bei einer leeren Runde keine Truhe", () => {
    const { effect } = completeRound(createNewSave(), {
      topicId: "wortarten",
      correct: 0,
      total: 0,
      now: NOW,
      random: mulberry32(5),
    });
    expect(effect.loot).toBeNull();
  });
});

describe("PIN der Elternansicht", () => {
  it("ist am Anfang nicht gesetzt", () => {
    expect(hasParentPin(createNewSave())).toBe(false);
  });

  it("nimmt eine vierstellige PIN an", () => {
    const save = setParentPin(createNewSave(), "1234");
    expect(hasParentPin(save)).toBe(true);
    expect(checkParentPin(save, "1234")).toBe(true);
  });

  it("weist falsch geformte PINs ab", () => {
    for (const unsinn of ["123", "12345", "abcd", "12 4", ""]) {
      expect(hasParentPin(setParentPin(createNewSave(), unsinn)), unsinn).toBe(false);
    }
  });

  it("erkennt eine falsche Eingabe", () => {
    const save = setParentPin(createNewSave(), "1234");
    expect(checkParentPin(save, "4321")).toBe(false);
  });

  it("lässt ohne gesetzte PIN niemanden durch", () => {
    expect(checkParentPin(createNewSave(), "1234")).toBe(false);
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const vorher = createNewSave();
    setParentPin(vorher, "1234");
    expect(vorher.parentPin).toBeNull();
  });
});

describe("toggleSound", () => {
  it("schaltet den Ton aus und wieder an", () => {
    const an = createNewSave();
    expect(an.settings.sound).toBe(true);

    const aus = toggleSound(an);
    expect(aus.settings.sound).toBe(false);
    expect(toggleSound(aus).settings.sound).toBe(true);
  });

  it("lässt den übrigen Spielstand unberührt", () => {
    const vorher = createNewSave({ heroName: "Finn" });

    const nachher = toggleSound(vorher);

    expect(nachher.hero).toBe(vorher.hero);
    expect(nachher.history).toBe(vorher.history);
  });
});
