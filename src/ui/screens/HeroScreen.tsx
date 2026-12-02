/**
 * Helden-Screen: Ausrüstung wechseln und Farbe wählen.
 *
 * Die Logik dafür liegt fertig in progress/actions.ts (equipItem, setPalette);
 * dieser Screen ist die Oberfläche dazu. Ohne ihn war alles, was nicht beim
 * Levelaufstieg automatisch angelegt wird, unerreichbar.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { HeroAvatar } from "@/game/avatar/HeroAvatar";
import { LOOT_ITEMS, PALETTES, RARITY_LABELS, SLOTS, SLOT_LABELS, itemById } from "@/game/items";
import type { Item, PaletteId, Slot } from "@/game/items";
import { useGame } from "@/progress/gameContext";
import { XpBar } from "@/ui/components/XpBar";

export function HeroScreen() {
  const { save, progress, equip, choosePalette, renameHero, resetProgress } = useGame();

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

          {/* Der Name im key: Nach einem Zurücksetzen steht der Standardname im
              Spielstand, und das Feld soll nachziehen. Ein Remount erledigt das
              ohne Effekt, der State aus Props spiegelt. */}
          <NameFeld key={save.hero.name} name={save.hero.name} onSave={renameHero} />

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
          <NeuAnfangen onReset={resetProgress} />
        </div>
      </div>
    </div>
  );
}

/** Heldenname ändern. Ohne das hieße jeder Held „Held“. */
function NameFeld({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [entwurf, setEntwurf] = useState(name);

  const sauber = entwurf.trim();
  const aenderbar = sauber.length > 0 && sauber !== name;

  return (
    <section className="platte bg-stein/70 p-5 ring-1 ring-messing/20">
      <h2 className="font-display mb-3 text-sm tracking-[0.18em] text-pergament-matt">NAME</h2>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (aenderbar) onSave(sauber);
        }}
      >
        <input
          type="text"
          value={entwurf}
          maxLength={20}
          onChange={(event) => setEntwurf(event.target.value)}
          aria-label="Name deines Helden"
          className="platte-klein min-w-48 flex-1 bg-nacht-tief/70 px-3 py-2 text-lg outline-none"
        />
        <button
          type="submit"
          disabled={!aenderbar}
          className="platte-klein bg-messing px-4 py-2 font-display text-sm tracking-[0.14em] text-nacht transition hover:bg-messing-glut disabled:cursor-not-allowed disabled:bg-stein-hell disabled:text-pergament-matt"
        >
          SPEICHERN
        </button>
      </form>
    </section>
  );
}

/**
 * Von vorn anfangen.
 *
 * Zweistufig, weil ein Fehlklick den gesamten Fortschritt kostet. Gehört
 * eigentlich in die Elternansicht (Phase 4) - bis die steht, wohnt der Knopf
 * hier unten und sieht bewusst unauffällig aus.
 */
function NeuAnfangen({ onReset }: { onReset: () => void }) {
  const [fragt, setFragt] = useState(false);

  if (!fragt) {
    return (
      <div className="pt-2 text-right">
        <button
          type="button"
          onClick={() => setFragt(true)}
          className="font-display text-xs tracking-[0.16em] text-pergament-matt underline-offset-4 hover:text-daneben hover:underline"
        >
          SPIEL ZURÜCKSETZEN
        </button>
      </div>
    );
  }

  return (
    <section className="platte bg-daneben/15 p-5 ring-1 ring-daneben/50">
      <p className="font-display text-sm tracking-[0.18em] text-daneben">WIRKLICH VON VORN?</p>
      <p className="mt-2 text-sm">
        Level, Punkte, Bestenliste, alle Fundstücke und der Lernstand werden gelöscht. Das lässt
        sich nicht rückgängig machen.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onReset}
          className="platte-klein bg-daneben px-4 py-2 font-display text-sm tracking-[0.14em] text-nacht transition hover:bg-daneben/80"
        >
          JA, ALLES LÖSCHEN
        </button>
        <button
          type="button"
          onClick={() => setFragt(false)}
          className="platte-klein bg-nacht-tief/70 px-4 py-2 font-display text-sm tracking-[0.14em] text-pergament transition hover:bg-stein-hell"
        >
          ABBRECHEN
        </button>
      </div>
    </section>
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
