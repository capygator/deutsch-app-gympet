/**
 * Spielstand im React-Baum.
 *
 * Der Provider hält den Spielstand, schreibt jede Änderung in den
 * localStorage und bietet die reinen Zustandsübergänge aus actions.ts als
 * Callbacks an. Sitzungsdaten (Combo, laufende Runde) gehören bewusst NICHT
 * hierher, sondern in den Quest-Screen.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { GameContext } from "./gameContext";
import type { GameContextValue } from "./gameContext";
import { mulberry32 } from "@/engine/random";
import {
  applyAnswer,
  completeRound,
  equipItem,
  setHeroName,
  setPalette,
  setParentPin,
  toggleSound,
} from "./actions";
import type { AnswerInput, RoundResult } from "./actions";
import { completeBoss } from "./boss";
import { claimDailyQuest } from "./dailyQuest";
import type { BossResult } from "./boss";
import { clearSave, exportSaveToJson, importSaveFromJson, loadSave, writeSave } from "./persist";
import { createNewSave, heroLevel } from "./save";
import type { MigrationOutcome, Save } from "./save";
import { levelProgress } from "./xp";

export function GameProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadSave(), []);
  const [save, setSaveState] = useState<Save>(initial.save);
  const [loadOutcome, setLoadOutcome] = useState<MigrationOutcome>(initial.outcome);

  // Spiegel des Spielstands, damit mehrere Änderungen in einem Tick nicht auf
  // einen veralteten Wert aufsetzen.
  const current = useRef<Save>(initial.save);

  const commit = useCallback((next: Save) => {
    current.current = next;
    setSaveState(next);
    writeSave(next);
  }, []);

  const answer = useCallback(
    (input: Omit<AnswerInput, "now">) => {
      const result = applyAnswer(current.current, { ...input, now: new Date() });
      commit(result.save);
      return result.effect;
    },
    [commit]
  );

  const finishRound = useCallback(
    (result: Omit<RoundResult, "now" | "random">) => {
      const outcome = completeRound(current.current, {
        ...result,
        now: new Date(),
        random: mulberry32(Date.now() >>> 0),
      });
      commit(outcome.save);
      return outcome.effect;
    },
    [commit]
  );

  const finishBoss = useCallback(
    (result: Omit<BossResult, "now" | "random">) => {
      const outcome = completeBoss(current.current, {
        ...result,
        now: new Date(),
        random: mulberry32(Date.now() >>> 0),
      });
      commit(outcome.save);
      return outcome.effect;
    },
    [commit]
  );

  const claimQuest = useCallback(() => {
    const outcome = claimDailyQuest(current.current, {
      now: new Date(),
      random: mulberry32(Date.now() >>> 0),
    });
    if (outcome.effect.claimed) commit(outcome.save);
    return outcome.effect;
  }, [commit]);

  const value = useMemo<GameContextValue>(
    () => ({
      save,
      level: heroLevel(save),
      progress: levelProgress(save.hero.xp),
      loadOutcome,
      answer,
      finishRound,
      finishBoss,
      claimQuest,
      equip: (slot, itemId) => commit(equipItem(current.current, slot, itemId)),
      choosePalette: (paletteId) => commit(setPalette(current.current, paletteId)),
      renameHero: (name) => commit(setHeroName(current.current, name)),
      toggleSound: () => commit(toggleSound(current.current)),
      setPin: (pin) => commit(setParentPin(current.current, pin)),
      resetProgress: () => {
        clearSave();
        const fresh = createNewSave();
        commit(fresh);
        setLoadOutcome("fresh");
      },
      exportJson: () => exportSaveToJson(current.current),
      importJson: (text) => {
        const result = importSaveFromJson(text);
        commit(result.save);
        setLoadOutcome(result.outcome);
        return result.outcome;
      },
    }),
    [answer, claimQuest, commit, finishBoss, finishRound, loadOutcome, save]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

