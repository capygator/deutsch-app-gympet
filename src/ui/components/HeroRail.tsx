import { Link } from "react-router-dom";
import { HeroAvatar } from "@/game/avatar/HeroAvatar";
import { SLOTS, SLOT_LABELS, itemById } from "@/game/items";
import type { PaletteId } from "@/game/items";
import { useGame } from "@/progress/gameContext";
import { DailyQuest } from "./DailyQuest";
import { XpBar } from "./XpBar";

/**
 * Linke Schiene: Avatar, Level, XP, Ausrüstung, Serie.
 * Auf schmalen Fenstern wird daraus ein Streifen oben.
 */
export function HeroRail() {
  const { save, progress, toggleSound } = useGame();
  const ton = save.settings.sound;

  // Eine Klasse pro Zustand, nicht zwei konkurrierende bg-Utilities: Bei zwei
  // entscheidet die Reihenfolge im Stylesheet, nicht die im String.
  const tonKlasse = ton
    ? "bg-nacht-tief/60 text-pergament hover:bg-stein-hell"
    : "bg-stein-hell/60 text-pergament-matt hover:bg-stein-hell";

  return (
    <aside className="platte flex flex-col gap-5 bg-stein/80 p-5 ring-1 ring-messing/25 lg:w-72">
      <div className="flex items-center gap-4 lg:flex-col lg:items-stretch">
        <div className="platte-klein grid shrink-0 place-items-center bg-nacht-tief/70 p-2">
          <HeroAvatar
            equipped={save.hero.equipped}
            palette={save.hero.palette as PaletteId}
            size={132}
          />
        </div>

        <div className="min-w-0 flex-1 lg:flex-none">
          <p className="font-display truncate text-2xl tracking-wide">{save.hero.name}</p>
          <p className="text-sm text-pergament-matt">
            {save.streak.current > 0
              ? `${save.streak.current} ${save.streak.current === 1 ? "Tag" : "Tage"} Serie`
              : "Erster Tag der Reise"}
          </p>
        </div>
      </div>

      <XpBar progress={progress} />

      <DailyQuest />

      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <p className="font-display text-xs tracking-[0.18em] text-pergament-matt">AUSRÜSTUNG</p>
          <Link
            to="/held"
            className="font-display text-xs tracking-[0.14em] text-messing hover:text-messing-glut"
          >
            ÄNDERN
          </Link>
        </div>
        <ul className="space-y-1.5">
          {SLOTS.map((slot) => {
            const item = save.hero.equipped[slot] ? itemById(save.hero.equipped[slot]!) : undefined;
            return (
              <li
                key={slot}
                className="platte-klein flex items-baseline justify-between gap-3 bg-nacht-tief/60 px-3 py-1.5 text-sm"
              >
                <span className="text-pergament-matt">{SLOT_LABELS[slot]}</span>
                <span className={item ? "text-pergament" : "text-pergament-matt/50"}>
                  {item?.name ?? "frei"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Der Ton steht im Spielstand, nicht nur in dieser Sitzung - wer ihn
          abschaltet, meint das meist dauerhaft. Der Zustand steht im Text und
          in aria-pressed, nicht allein in der Farbe. */}
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={ton}
        className={[
          "platte-klein px-3 py-2 font-display text-xs tracking-[0.16em] transition",
          tonKlasse,
        ].join(" ")}
      >
        {ton ? "♪ TON AN" : "♪ TON AUS"}
      </button>
    </aside>
  );
}
