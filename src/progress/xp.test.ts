import { describe, expect, it } from "vitest";
import {
  MAX_LEVEL,
  XP_PER_CORRECT,
  addXp,
  comboMultiplier,
  cumulativeXpForLevel,
  levelForXp,
  levelProgress,
  xpForAnswer,
} from "./xp";

describe("comboMultiplier", () => {
  it("gibt ohne Serie keinen Bonus", () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(2)).toBe(1);
  });

  it("belohnt drei richtige in Folge mit x1.5", () => {
    expect(comboMultiplier(3)).toBe(1.5);
    expect(comboMultiplier(5)).toBe(1.5);
  });

  it("belohnt sechs richtige in Folge mit x2 und steigert nicht weiter", () => {
    expect(comboMultiplier(6)).toBe(2);
    expect(comboMultiplier(50)).toBe(2);
  });

  it("behandelt eine unterbrochene Serie wie keinen Bonus", () => {
    expect(comboMultiplier(0)).toBe(1);
  });
});

describe("xpForAnswer", () => {
  it("gibt den Basiswert ohne Combo", () => {
    expect(xpForAnswer(1)).toBe(XP_PER_CORRECT);
  });

  it("multipliziert mit der Combo und liefert ganze Zahlen", () => {
    expect(xpForAnswer(3)).toBe(15);
    expect(xpForAnswer(6)).toBe(20);
    expect(Number.isInteger(xpForAnswer(4))).toBe(true);
  });
});

describe("cumulativeXpForLevel", () => {
  it("startet bei Level 1 mit 0 XP", () => {
    expect(cumulativeXpForLevel(1)).toBe(0);
  });

  it("ist streng monoton steigend bis zum Maximallevel", () => {
    for (let level = 2; level <= MAX_LEVEL; level += 1) {
      expect(cumulativeXpForLevel(level)).toBeGreaterThan(cumulativeXpForLevel(level - 1));
    }
  });

  it("lässt die ersten fünf Level in der ersten Sitzung fallen (<= 300 XP)", () => {
    expect(cumulativeXpForLevel(5)).toBeLessThanOrEqual(300);
  });

  it("belohnt die allererste richtige Antwort sofort mit Level 2", () => {
    expect(cumulativeXpForLevel(2)).toBeLessThanOrEqual(XP_PER_CORRECT);
  });

  it("wird oberhalb des Maximallevels nicht weitergerechnet", () => {
    expect(cumulativeXpForLevel(MAX_LEVEL + 5)).toBe(cumulativeXpForLevel(MAX_LEVEL));
  });
});

describe("Kalibrierung der Levelkurve", () => {
  // Zielbild: 15 Minuten pro Schultag, ca. 25 Antworten, ca. 300 XP mit Combos,
  // ca. 180 Spieltage im Schuljahr.
  const XP_PER_DAY = 300;
  const SCHOOL_DAYS = 180;

  it("macht Level 40 in einem Schuljahr erreichbar", () => {
    const level = levelForXp(XP_PER_DAY * SCHOOL_DAYS);
    expect(level).toBeGreaterThanOrEqual(38);
    expect(level).toBeLessThanOrEqual(MAX_LEVEL);
  });

  it("verschenkt das Maximallevel nicht schon nach einem Monat", () => {
    expect(levelForXp(XP_PER_DAY * 30)).toBeLessThan(MAX_LEVEL);
  });
});

describe("levelForXp", () => {
  it("bildet die Schwellen exakt ab", () => {
    for (let level = 1; level <= MAX_LEVEL; level += 1) {
      expect(levelForXp(cumulativeXpForLevel(level))).toBe(level);
    }
  });

  it("bleibt eine XP unter der Schwelle im alten Level", () => {
    expect(levelForXp(cumulativeXpForLevel(7) - 1)).toBe(6);
  });

  it("deckelt bei MAX_LEVEL", () => {
    expect(levelForXp(10_000_000)).toBe(MAX_LEVEL);
  });

  it("behandelt negative Werte als Level 1", () => {
    expect(levelForXp(-5)).toBe(1);
  });
});

describe("levelProgress", () => {
  it("zeigt am Levelstart ein Verhältnis von 0", () => {
    const progress = levelProgress(cumulativeXpForLevel(4));
    expect(progress.level).toBe(4);
    expect(progress.xpIntoLevel).toBe(0);
    expect(progress.ratio).toBe(0);
  });

  it("zeigt kurz vor dem Levelaufstieg ein Verhältnis nahe 1", () => {
    const progress = levelProgress(cumulativeXpForLevel(5) - 1);
    expect(progress.level).toBe(4);
    expect(progress.ratio).toBeGreaterThan(0.9);
    expect(progress.ratio).toBeLessThan(1);
  });

  it("zeigt im Maximallevel eine volle Leiste", () => {
    const progress = levelProgress(cumulativeXpForLevel(MAX_LEVEL) + 500);
    expect(progress.level).toBe(MAX_LEVEL);
    expect(progress.xpForNextLevel).toBe(0);
    expect(progress.ratio).toBe(1);
  });
});

describe("addXp", () => {
  it("addiert XP ohne Levelaufstieg", () => {
    const result = addXp({ level: 1, xp: 0 }, 3);
    expect(result).toEqual({ level: 1, xp: 3, levelsGained: 0 });
  });

  it("meldet einen Levelaufstieg", () => {
    const result = addXp({ level: 1, xp: 0 }, cumulativeXpForLevel(2));
    expect(result.level).toBe(2);
    expect(result.levelsGained).toBe(1);
  });

  it("meldet mehrere Level auf einmal bei einem großen Brocken XP", () => {
    const result = addXp({ level: 1, xp: 0 }, cumulativeXpForLevel(6));
    expect(result.level).toBe(6);
    expect(result.levelsGained).toBe(5);
  });

  it("sammelt XP im Maximallevel weiter, ohne Level zu melden", () => {
    const atMax = { level: MAX_LEVEL, xp: cumulativeXpForLevel(MAX_LEVEL) };
    const result = addXp(atMax, 1000);
    expect(result.level).toBe(MAX_LEVEL);
    expect(result.levelsGained).toBe(0);
    expect(result.xp).toBe(atMax.xp + 1000);
  });

  it("ignoriert negative XP-Gutschriften", () => {
    const result = addXp({ level: 3, xp: 50 }, -20);
    expect(result.xp).toBe(50);
    expect(result.levelsGained).toBe(0);
  });
});
