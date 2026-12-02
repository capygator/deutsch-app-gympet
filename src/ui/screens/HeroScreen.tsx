/**
 * Helden-Screen: Ausrüstung wechseln und Farbe wählen.
 *
 * Die Logik dafür liegt fertig in progress/actions.ts (equipItem, setPalette);
 * dieser Screen ist die Oberfläche dazu. Ohne ihn war alles, was nicht beim
 * Levelaufstieg automatisch angelegt wird, unerreichbar.
 */

import { Link } from "react-router-dom";
import { HeroAvatar } from "@/game/avatar/HeroAvatar";
import { LOOT_ITEMS, PALETTES, RARITY_LABELS, SLOTS, SLOT_LABELS, itemById } from "@/game/items";
import type { Item, PaletteId, Slot } from "@/game/items";
import { useGame } from "@/progress/gameContext";
import { XpBar } from "@/ui/components/XpBar";

export function HeroScreen() {
  const { save, progress, equip, choosePalette } = useGame();

  const besitz = save.inventory
    .map((id) => itemById(id))
    .filter((item): item is Item => item !== undefined);

  return (
    <div className="mx-auto max-w-5xl p-5 lg:p-8">
      <Link
        to="/"
        className="font-display text-xs tracking-[0.18em] text-pergament-matt hover:text-messing"
      >
        ◀ ZUR KARTE
      </Link>
      <h1 className="font-display text-4xl tracking-[0.06em] sm:text-5xl">{save.hero.name}</h1>
      <p className="text-pergament-matt">
        {save.inventory.filter((id) => LOOT_ITEMS.some((item) => item.id === id)).length} von{" "}
        {LOOT_ITEMS.length} Fundstücken gesammelt
      </p>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <section className="platte shrink-0 bg-stein/70 p-6 ring-1 ring-messing/20 lg:w-80">
          <div className="platte-klein grid place-items-center bg-nacht-tief/70 p-4">
            <HeroAvatar
              equipped={save.hero.equipped}
              palette={save.hero.palette as PaletteId}
              size={220}
            />
          </div>
          <div className="mt-5">
            <XpBar progress={progress} />
          </div>
        </section>

        <div className="min-w-0 flex-1 space-y-4">
          {SLOTS.map((slot) => (
            <SlotRegal
              key={slot}
              slot={slot}
              getragen={save.hero.equipped[slot]}
              auswahl={besitz.filter((item) => item.slot === slot)}
              onWaehlen={(itemId) => equip(slot, itemId)}
            />
          ))}

          <section className="platte bg-stein/70 p-5 ring-1 ring-messing/20">
            <h2 className="font-display mb-3 text-sm tracking-[0.18em] text-pergament-matt">
              FARBE
            </h2>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((palette) => {
                const aktiv = palette.id === save.hero.palette;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => choosePalette(palette.id)}
                    aria-pressed={aktiv}
                    className={[
                      "platte-klein flex items-center gap-2 px-3 py-2 text-sm transition",
                      aktiv ? "bg-stein-hell ring-2 ring-messing" : "bg-nacht-tief/70 hover:bg-stein-hell",
                    ].join(" ")}
                  >
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: palette.accent }}
                      aria-hidden="true"
                    />
                    {palette.name}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function SlotRegal({
  slot,
  getragen,
  auswahl,
  onWaehlen,
}: {
  slot: Slot;
  getragen: string | null;
  auswahl: Item[];
  onWaehlen: (itemId: string | null) => void;
}) {
  return (
    <section className="platte bg-stein/70 p-5 ring-1 ring-messing/20">
      <h2 className="font-display mb-3 text-sm tracking-[0.18em] text-pergament-matt">
        {SLOT_LABELS[slot].toUpperCase()}
      </h2>

      {auswahl.length === 0 ? (
        <p className="text-sm text-pergament-matt/70">
          Noch nichts gefunden. Truhen und Levelaufstiege bringen Nachschub.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {auswahl.map((item) => {
            const aktiv = item.id === getragen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onWaehlen(aktiv ? null : item.id)}
                aria-pressed={aktiv}
                className={[
                  "platte-klein px-3 py-2 text-left text-sm transition",
                  aktiv ? "bg-stein-hell ring-2 ring-messing" : "bg-nacht-tief/70 hover:bg-stein-hell",
                ].join(" ")}
              >
                <span className="block font-semibold">{item.name}</span>
                <span className="block text-xs text-pergament-matt">
                  {RARITY_LABELS[item.rarity]}
                  {aktiv ? " · angelegt" : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
