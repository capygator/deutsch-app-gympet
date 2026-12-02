import { AnimatePresence, motion } from "framer-motion";
import { useDialogTastatur } from "@/ui/useDialogTastatur";
import type { Item } from "@/game/items";
import { RARITY_LABELS, SLOT_LABELS } from "@/game/items";

export type LevelUpInfo = {
  level: number;
  unlocked: Item[];
};

/**
 * Der orchestrierte Moment der App: Levelstempel, Messing-Sweep, dann die
 * freigeschalteten Items. Klick, Enter oder Escape schließen.
 */
export function LevelUpOverlay({
  info,
  onClose,
}: {
  info: LevelUpInfo | null;
  onClose: () => void;
}) {
  const knopf = useDialogTastatur(info !== null, onClose);

  return (
    <AnimatePresence>
      {info && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-nacht-tief/80 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Level ${info.level} erreicht`}
        >
          <motion.div
            className="platte w-full max-w-md bg-stein p-8 text-center ring-1 ring-messing/40"
            initial={{ scale: 0.86, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            <motion.div
              className="hexagon mx-auto grid h-24 w-20 place-items-center bg-messing text-nacht"
              initial={{ scale: 1.7, rotate: -8, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 260, damping: 14 }}
            >
              <span className="font-display text-4xl leading-none">{info.level}</span>
            </motion.div>

            <p className="font-display mt-5 text-3xl tracking-[0.12em]">LEVEL {info.level}</p>

            {info.unlocked.length > 0 ? (
              <>
                <p className="mt-2 text-sm text-pergament-matt">Neu in deinem Inventar</p>
                <ul className="mt-4 space-y-2">
                  {info.unlocked.map((item, index) => (
                    <motion.li
                      key={item.id}
                      className="platte-klein flex items-center justify-between gap-3 bg-nacht-tief/70 px-4 py-3 text-left"
                      initial={{ opacity: 0, x: -24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.12 }}
                    >
                      <span>
                        <span className="block font-semibold">{item.name}</span>
                        <span className="block text-xs text-pergament-matt">
                          {SLOT_LABELS[item.slot]} · {RARITY_LABELS[item.rarity]}
                        </span>
                      </span>
                      <span className="font-display text-xs tracking-[0.18em] text-messing">
                        ANGELEGT
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-pergament-matt">Weiter so.</p>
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
    </AnimatePresence>
  );
}
