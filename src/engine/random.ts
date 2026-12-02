/**
 * Deterministischer Zufall.
 *
 * Aufgabenauswahl und Loot müssen reproduzierbar sein: ein Testfall soll
 * dieselbe Folge erzeugen, und ein wiederaufgenommener Spielstand soll dieselbe
 * Aufgabe wiedervorlegen können.
 */

/** Kleiner, schneller PRNG (mulberry32). Liefert Werte in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates auf einer Kopie; die Eingabe bleibt unberührt. */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = copy[i] as T;
    const b = copy[j] as T;
    copy[i] = b;
    copy[j] = a;
  }
  return copy;
}

/** Seed aus einem beliebigen String, z.B. einer Sitzungs-ID. */
export function seedFromString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
