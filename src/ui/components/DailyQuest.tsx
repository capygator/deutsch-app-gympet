/**
 * Tagesquest in der Helden-Schiene.
 *
 * Zeigt den Fortschritt des Tages und, sobald das Ziel steht, einen Knopf zum
 * Abholen. Das Abholen ist bewusst ein eigener Klick und passiert nicht
 * nebenbei - sonst geht der Moment im Rundenende unter.
 */

import { useState } from "react";
import { createPortal } from "react-dom";
import { useDialogTastatur } from "@/ui/useDialogTastatur";
import { AnimatePresence, motion } from "framer-motion";
import { RARITY_LABELS } from "@/game/items";
import { DAILY_QUEST_GOAL, dailyProgress, dailyQuestState } from "@/progress/dailyQuest";
import type { DailyQuestEffect } from "@/progress/dailyQuest";
import { useGame } from "@/progress/gameContext";

export function DailyQuest() {
  const { save, claimQuest } = useGame();
  const [belohnung, setBelohnung] = useState<DailyQuestEffect | null>(null);

  const stand = dailyProgress(save);
  const zustand = dailyQuestState(save);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="font-display text-xs tracking-[0.18em] text-pergament-matt">TAGESQUEST</p>
        <p className="font-display text-xs tracking-[0.14em] text-messing">
          {zustand === "erledigt" ? "ERLEDIGT" : `${stand} / ${DAILY_QUEST_GOAL}`}
        </p>
      </div>

      {zustand === "abholbar" ? (
        <button
          type="button"
          onClick={() => setBelohnung(claimQuest())}
          className="platte-klein w-full bg-messing px-3 py-2 font-display text-sm tracking-[0.14em] text-nacht transition hover:bg-messing-glut"
        >
          BELOHNUNG ABHOLEN
        </button>
      ) : (
        <div className="platte-klein h-2 w-full bg-nacht-tief">
          <div
            className="h-full bg-messing transition-[width] duration-500"
            style={{ width: `${Math.round((stand / DAILY_QUEST_GOAL) * 100)}%` }}
          />
        </div>
      )}

      {zustand === "offen" && (
        <p className="mt-1.5 text-xs text-pergament-matt">
          Noch {DAILY_QUEST_GOAL - stand}{" "}
          {DAILY_QUEST_GOAL - stand === 1 ? "Aufgabe" : "Aufgaben"} bis zur Tagesbelohnung.
        </p>
      )}

      <Belohnung effect={belohnung} onClose={() => setBelohnung(null)} />
    </div>
  );
}

function Belohnung({
  effect,
  onClose,
}: {
  effect: DailyQuestEffect | null;
  onClose: () => void;
}) {
  const knopf = useDialogTastatur(effect?.claimed === true, onClose);

  // Als Portal an den body: Die Helden-Schiene hat ein clip-path, und das
  // macht sie zum Bezugsrahmen für position:fixed - der Dialog würde darin
  // abgeschnitten statt über der Seite zu liegen.
  return createPortal(
    <AnimatePresence>
      {effect?.claimed && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-nacht-tief/80 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Tagesquest abgeholt"
        >
          <motion.div
            className="platte w-full max-w-sm bg-stein p-8 text-center ring-1 ring-messing/40"
            initial={{ scale: 0.88, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            <p className="font-display text-sm tracking-[0.2em] text-pergament-matt">TAGESQUEST</p>
            <p className="font-display mt-1 text-3xl tracking-[0.06em]">GESCHAFFT</p>

            <p className="mt-5 text-lg">
              <span className="text-messing">+{effect.xpBonus} XP</span>
            </p>

            {effect.loot?.item ? (
              <div className="platte-klein mt-4 bg-nacht-tief/70 px-4 py-3">
                <p className="font-semibold">{effect.loot.item.name}</p>
                <p className="text-xs text-pergament-matt">
                  {effect.loot.rarity ? RARITY_LABELS[effect.loot.rarity] : ""}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-pergament-matt">
                Alles gefunden – die Truhe gab stattdessen XP.
              </p>
            )}

            {effect.unlocked.length > 0 && (
              <p className="mt-4 text-sm text-messing">
                Neues Level: {effect.unlocked.map((item) => item.name).join(", ")}
              </p>
            )}

            <button
              ref={knopf}
              type="button"
              onClick={onClose}
              className="platte-klein mt-7 w-full bg-messing px-5 py-3 font-display tracking-[0.14em] text-nacht transition hover:bg-messing-glut"
            >
              WEITER
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
