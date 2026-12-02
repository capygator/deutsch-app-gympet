/**
 * Context und Zugriffshook des Spielstands.
 *
 * Bewusst getrennt von GameProvider.tsx: Eine Datei, die sowohl eine Komponente
 * als auch einen Hook exportiert, kann Fast Refresh nicht aktualisieren - beim
 * Speichern geht sonst der gesamte Context verloren.
 */

import { createContext, useContext } from "react";
import type { PaletteId, Slot } from "@/game/items";
import type { AnswerEffect, AnswerInput, RoundEffect, RoundResult } from "./actions";
import type { BossEffect, BossResult } from "./boss";
import type { DailyQuestEffect } from "./dailyQuest";
import type { MigrationOutcome, Save } from "./save";
import type { LevelProgress } from "./xp";

export type GameContextValue = {
  save: Save;
  level: number;
  progress: LevelProgress;
  /** Ergebnis des Ladevorgangs, damit die Oberfläche eine Reparatur melden kann. */
  loadOutcome: MigrationOutcome;
  answer(input: Omit<AnswerInput, "now">): AnswerEffect;
  /** Schließt eine Runde ab und meldet, ob sie eine Region geöffnet hat. */
  finishRound(result: Omit<RoundResult, "now" | "random">): RoundEffect;
  /** Schließt einen Boss-Kampf ab und meldet Sieg und Beute. */
  finishBoss(result: Omit<BossResult, "now" | "random">): BossEffect;
  /** Holt die Tagesquest ab. Tut nichts, wenn sie nicht abholbar ist. */
  claimQuest(): DailyQuestEffect;
  equip(slot: Slot, itemId: string | null): void;
  choosePalette(paletteId: PaletteId): void;
  renameHero(name: string): void;
  /** Klänge an- oder abschalten. Die Einstellung steht im Spielstand. */
  toggleSound(): void;
  resetProgress(): void;
  /** PIN der Elternansicht setzen oder ändern. */
  setPin(pin: string): void;
  exportJson(): string;
  importJson(text: string): MigrationOutcome;
};

export const GameContext = createContext<GameContextValue | null>(null);

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame braucht einen GameProvider im Baum");
  return value;
}
