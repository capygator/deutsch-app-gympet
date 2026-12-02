/**
 * Item-Katalog der Heldenreise.
 *
 * Alles hier ist rein kosmetisch: Es verändert das Aussehen des Avatars,
 * niemals die Schwierigkeit oder die XP-Ausbeute.
 */

export const SLOTS = ["ruestung", "helm", "waffe", "umhang"] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABELS: Readonly<Record<Slot, string>> = {
  ruestung: "Rüstung",
  helm: "Helm",
  waffe: "Waffe",
  umhang: "Umhang",
};

export const RARITIES = ["haeufig", "selten", "episch", "legendaer"] as const;
export type Rarity = (typeof RARITIES)[number];

export const RARITY_LABELS: Readonly<Record<Rarity, string>> = {
  haeufig: "Häufig",
  selten: "Selten",
  episch: "Episch",
  legendaer: "Legendär",
};

export type Item = {
  id: string;
  slot: Slot;
  name: string;
  rarity: Rarity;
  /**
   * Zeichenvariante am Avatar. Die Form steckt in game/avatar/looks.ts, nicht
   * hier - so bleibt der Katalog reine Daten.
   */
  look?: string;
  /**
   * Level, bei dem das Item garantiert freigeschaltet wird. Items ohne dieses
   * Feld kommen ausschließlich aus Truhen (Phase 2).
   */
  unlockLevel?: number;
  /** Nur für Ruestungen: Stufe 1 bis 6, steuert die Darstellung am Avatar. */
  armorTier?: number;
};

/**
 * Ruestungsstufen liegen auf den Leveln 1, 6, 12, 18, 24 und 30. Das weicht
 * bewusst vom "jedes 5. Level" des Plans ab: So landen alle sechs Stufen im
 * erreichbaren Bereich und Mythril fällt wie vorgesehen um Level 30.
 */
export const ITEMS: readonly Item[] = [
  // Rüstung: kommt ausschließlich über Levelaufstiege, nie aus Truhen.
  { id: "ruestung-leinen", slot: "ruestung", name: "Leinenkluft", rarity: "haeufig", unlockLevel: 1, armorTier: 1 },
  { id: "waffe-holzschwert", slot: "waffe", name: "Holzschwert", rarity: "haeufig", unlockLevel: 3, look: "holz" },
  { id: "helm-lederkappe", slot: "helm", name: "Lederkappe", rarity: "haeufig", unlockLevel: 5, look: "kappe" },
  { id: "ruestung-leder", slot: "ruestung", name: "Lederrüstung", rarity: "haeufig", unlockLevel: 6, armorTier: 2 },
  { id: "ruestung-kette", slot: "ruestung", name: "Kettenhemd", rarity: "selten", unlockLevel: 12, armorTier: 3 },
  { id: "ruestung-platte", slot: "ruestung", name: "Plattenrüstung", rarity: "selten", unlockLevel: 18, armorTier: 4 },
  { id: "ruestung-drachenplatte", slot: "ruestung", name: "Drachenplatte", rarity: "episch", unlockLevel: 24, armorTier: 5 },
  { id: "ruestung-mythril", slot: "ruestung", name: "Mythrilpanzer", rarity: "legendaer", unlockLevel: 30, armorTier: 6 },

  // Beute: ohne unlockLevel, kommt nur aus Truhen.
  { id: "helm-kapuze", slot: "helm", name: "Wanderkapuze", rarity: "haeufig", look: "kapuze" },
  { id: "waffe-kurzschwert", slot: "waffe", name: "Kurzschwert", rarity: "haeufig", look: "kurzschwert" },
  { id: "umhang-wolle", slot: "umhang", name: "Wollumhang", rarity: "haeufig", look: "schlicht" },
  { id: "umhang-waldmantel", slot: "umhang", name: "Waldmantel", rarity: "haeufig", look: "zackig" },

  { id: "helm-eisenhelm", slot: "helm", name: "Eisenhelm", rarity: "selten", look: "eisen" },
  { id: "helm-federhut", slot: "helm", name: "Federhut", rarity: "selten", look: "feder" },
  { id: "waffe-streitaxt", slot: "waffe", name: "Streitaxt", rarity: "selten", look: "axt" },
  { id: "waffe-bogen", slot: "waffe", name: "Jagdbogen", rarity: "selten", look: "bogen" },
  { id: "umhang-sternen", slot: "umhang", name: "Sternenumhang", rarity: "selten", look: "sterne" },
  { id: "umhang-federmantel", slot: "umhang", name: "Federmantel", rarity: "selten", look: "federn" },

  { id: "helm-hoernerhelm", slot: "helm", name: "Hörnerhelm", rarity: "episch", look: "hoerner" },
  { id: "waffe-flammenklinge", slot: "waffe", name: "Flammenklinge", rarity: "episch", look: "flamme" },
  { id: "umhang-phoenix", slot: "umhang", name: "Phönixmantel", rarity: "episch", look: "phoenix" },

  { id: "helm-drachenhelm", slot: "helm", name: "Drachenhelm", rarity: "legendaer", look: "drache" },
  { id: "waffe-runenschwert", slot: "waffe", name: "Runenschwert", rarity: "legendaer", look: "rune" },
  { id: "umhang-schatten", slot: "umhang", name: "Schattenmantel", rarity: "legendaer", look: "schatten" },
];

/** Items, die aus Truhen kommen können: alles ohne feste Levelfreischaltung. */
export const LOOT_ITEMS: readonly Item[] = ITEMS.filter((item) => item.unlockLevel === undefined);

const BY_ID = new Map<string, Item>(ITEMS.map((item) => [item.id, item]));

export function itemById(id: string): Item | undefined {
  return BY_ID.get(id);
}

export function isItemId(id: string): boolean {
  return BY_ID.has(id);
}

/** Items, die genau bei diesem Level freigeschaltet werden. */
export function unlocksForLevel(level: number): Item[] {
  return ITEMS.filter((item) => item.unlockLevel === level);
}

/**
 * Items, die beim Aufstieg von einem Level auf ein anderes dazukommen.
 * Deckt auch einen Sprung über mehrere Level ab (große Combo in Sitzung 1).
 */
export function unlocksBetween(fromLevel: number, toLevel: number): Item[] {
  const unlocked: Item[] = [];
  for (let level = fromLevel + 1; level <= toLevel; level += 1) {
    unlocked.push(...unlocksForLevel(level));
  }
  return unlocked;
}

/** Ausrüstung beim Spielstart. */
export const STARTING_EQUIPMENT: Readonly<Record<Slot, string | null>> = {
  ruestung: "ruestung-leinen",
  helm: null,
  waffe: null,
  umhang: null,
};

export const PALETTES = [
  { id: "stahl", name: "Stahlblau", accent: "#6366f1" },
  { id: "glut", name: "Glutrot", accent: "#ef4444" },
  { id: "moos", name: "Moosgrün", accent: "#22c55e" },
  { id: "amethyst", name: "Amethyst", accent: "#a855f7" },
  { id: "bernstein", name: "Bernstein", accent: "#f59e0b" },
  { id: "frost", name: "Frostblau", accent: "#67e8f9" },
  { id: "rose", name: "Rosenrot", accent: "#fb7185" },
  { id: "limette", name: "Limette", accent: "#a3e635" },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];

export const DEFAULT_PALETTE: PaletteId = "stahl";

export function isPaletteId(id: string): boolean {
  return PALETTES.some((palette) => palette.id === id);
}
