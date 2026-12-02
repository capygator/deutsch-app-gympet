/**
 * Zugriff auf die Klänge, am Spielstand entlang.
 *
 * Der Hook ist die einzige Stelle, die entscheidet, ob getönt wird. Dadurch
 * gibt es keinen zweiten Schalter neben `save.settings.sound`: Wer den Ton in
 * der Helden-Schiene abschaltet, hat ihn überall abgeschaltet.
 */

import { useCallback } from "react";
import { playKlang } from "@/game/sound";
import type { Klang } from "@/game/sound";
import { useGame } from "@/progress/gameContext";

export function useKlang(): (name: Klang) => void {
  const { save } = useGame();
  const an = save.settings.sound;

  return useCallback(
    (name: Klang) => {
      if (an) playKlang(name);
    },
    [an]
  );
}
