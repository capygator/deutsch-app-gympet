/**
 * XP- und Levelmathematik der Heldenreise.
 *
 * Reine Funktionen, keine React- oder Storage-Abhängigkeit, damit die
 * Progressionskurve ohne DOM getestet werden kann.
 */

/** Basis-XP für eine richtige Antwort, vor dem Combo-Multiplikator. */
export const XP_PER_CORRECT = 10;

/** Hoechstes erreichbares Level. */
export const MAX_LEVEL = 40;

/**
 * Kalibrierung der Kurve: Bei 15 Minuten pro Schultag (ca. 25 Antworten,
 * ca. 300 XP inklusive Combos) und ca. 180 Schultagen soll Level 40 am Ende
 * eines Schuljahres fallen. Daraus ergibt sich das Gesamtbudget.
 */
const XP_TO_MAX_LEVEL = 54_000;

/**
 * Exponent der Kurve. Werte über 2 machen die ersten Level sehr billig
 * (sofortiger Einstiegserfolg) und die späteren teuer, ohne dass das
 * Gesamtbudget gesprengt wird.
 */
const CURVE_EXPONENT = 2.4;

/** Kumulative XP-Schwelle je Level, Index 0 entspricht Level 1. */
const CUMULATIVE_XP: readonly number[] = buildCurve();

function buildCurve(): number[] {
  const scale = XP_TO_MAX_LEVEL / Math.pow(MAX_LEVEL - 1, CURVE_EXPONENT);
  const table: number[] = [];
  for (let level = 1; level <= MAX_LEVEL; level += 1) {
    table.push(Math.round(scale * Math.pow(level - 1, CURVE_EXPONENT)));
  }
  return table;
}

/**
 * Combo-Multiplikator innerhalb einer Sitzung.
 *
 * @param correctStreak Anzahl der richtigen Antworten in Folge, die aktuelle
 *   eingeschlossen. Ein Fehler setzt die Serie beim Aufrufer auf 0 zurück.
 */
export function comboMultiplier(correctStreak: number): number {
  if (correctStreak >= 6) return 2;
  if (correctStreak >= 3) return 1.5;
  return 1;
}

/** XP-Gutschrift für eine richtige Antwort bei gegebener Serie. */
export function xpForAnswer(correctStreak: number): number {
  return Math.round(XP_PER_CORRECT * comboMultiplier(correctStreak));
}

/**
 * Gesamt-XP, die nötig sind, um das angegebene Level zu erreichen.
 * Level 1 beginnt bei 0 XP; oberhalb von MAX_LEVEL bleibt die Schwelle stehen.
 */
export function cumulativeXpForLevel(level: number): number {
  const index = Math.min(Math.max(Math.floor(level), 1), MAX_LEVEL) - 1;
  return CUMULATIVE_XP[index] ?? 0;
}

/** Level, das mit der angegebenen Gesamt-XP erreicht ist. */
export function levelForXp(totalXp: number): number {
  if (!Number.isFinite(totalXp) || totalXp <= 0) return 1;
  for (let level = MAX_LEVEL; level >= 1; level -= 1) {
    if (totalXp >= cumulativeXpForLevel(level)) return level;
  }
  return 1;
}

export type LevelProgress = {
  level: number;
  /** XP, die innerhalb des aktuellen Levels schon gesammelt sind. */
  xpIntoLevel: number;
  /** XP-Spanne des aktuellen Levels; im Maximallevel 0. */
  xpForNextLevel: number;
  /** Füllstand der XP-Leiste zwischen 0 und 1. */
  ratio: number;
};

/** Aufbereitung der Gesamt-XP für die XP-Leiste in der Oberfläche. */
export function levelProgress(totalXp: number): LevelProgress {
  const level = levelForXp(totalXp);
  const reached = cumulativeXpForLevel(level);
  const xpIntoLevel = Math.max(0, totalXp - reached);

  if (level >= MAX_LEVEL) {
    return { level: MAX_LEVEL, xpIntoLevel, xpForNextLevel: 0, ratio: 1 };
  }

  const xpForNextLevel = cumulativeXpForLevel(level + 1) - reached;
  return {
    level,
    xpIntoLevel,
    xpForNextLevel,
    ratio: xpIntoLevel / xpForNextLevel,
  };
}

export type HeroXp = { level: number; xp: number };

export type XpGain = HeroXp & {
  /** Wie viele Level dieser Zugewinn gebracht hat; steuert das Level-Up-Overlay. */
  levelsGained: number;
};

/**
 * Schreibt eine XP-Gutschrift fort. Negative oder ungültige Gutschriften
 * ändern nichts, damit ein Rechenfehler keinen Fortschritt vernichtet.
 */
export function addXp(current: HeroXp, gained: number): XpGain {
  if (!Number.isFinite(gained) || gained <= 0) {
    return { ...current, levelsGained: 0 };
  }

  const xp = current.xp + gained;
  const level = levelForXp(xp);
  return { level, xp, levelsGained: Math.max(0, level - current.level) };
}
