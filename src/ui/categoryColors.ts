/**
 * Feste Farbe je Wortart-Kategorie.
 *
 * Die Zuordnung ist über die ganze App stabil: Wer einmal gelernt hat, dass
 * Nomen eisblau sind, erkennt sie auf der nächsten Karte wieder. Kategorien
 * ohne eigene Farbe bekommen Messing als neutralen Fallback.
 */

export const CATEGORY_COLORS: Readonly<Record<string, string>> = {
  nomen: "var(--color-wortart-nomen)",
  verb: "var(--color-wortart-verb)",
  artikel: "var(--color-wortart-artikel)",
  adjektiv: "var(--color-wortart-adjektiv)",
  praeposition: "var(--color-wortart-praeposition)",
  konjunktion: "var(--color-wortart-konjunktion)",
  adverb: "var(--color-wortart-adverb)",
  pronomen: "var(--color-wortart-pronomen)",

  // Adverbiale Kategorien teilen sich die Farben mit den Satzgliedern:
  // Zeit, Ort, Art und Weise, Grund sehen überall gleich aus.
  temporal: "var(--color-wortart-adverb)",
  lokal: "var(--color-wortart-nomen)",
  modal: "var(--color-wortart-adjektiv)",
  kausal: "var(--color-wortart-konjunktion)",
};

export function categoryColor(categoryId: string): string {
  return CATEGORY_COLORS[categoryId] ?? "var(--color-messing)";
}
