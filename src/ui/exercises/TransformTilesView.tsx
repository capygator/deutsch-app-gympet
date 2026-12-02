/**
 * Satz aus Kacheln bauen.
 *
 * Oben der Ausgangssatz, darunter die eigene Zeile, darunter der Vorrat. Ein
 * Klick legt eine Kachel in die Zeile, ein Klick in der Zeile nimmt sie zurück.
 * Es gibt immer mindestens eine überzählige Kachel - meist das falsche
 * Hilfsverb, denn genau das ist der Fehler, den die Aufgabe prüft.
 */

import { useEffect } from "react";
import type { TransformTilesExercise } from "@/content/schema";
import type { TransformTilesResult } from "@/engine/grade";

export type TransformTilesViewProps = {
  exercise: TransformTilesExercise;
  /** Indizes der gelegten Kacheln, in der gelegten Reihenfolge. */
  order: number[];
  onOrderChange(next: number[]): void;
  result: TransformTilesResult | null;
  disabled: boolean;
};

export function TransformTilesView({
  exercise,
  order,
  onOrderChange,
  result,
  disabled,
}: TransformTilesViewProps) {
  const vorrat = exercise.tiles
    .map((text, index) => ({ text, index }))
    .filter((kachel) => !order.includes(kachel.index));

  const legen = (index: number) => {
    if (disabled) return;
    onOrderChange([...order, index]);
  };

  // Ziffern legen die n-te Kachel aus dem Vorrat, Rücktaste nimmt die letzte
  // zurück. Ohne das ließe sich der Satzbau nur mit der Maus bedienen.
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Backspace") {
        if (order.length > 0) {
          event.preventDefault();
          onOrderChange(order.slice(0, -1));
        }
        return;
      }
      const stelle = Number.parseInt(event.key, 10) - 1;
      const kachel = vorrat[stelle];
      if (kachel) {
        event.preventDefault();
        onOrderChange([...order, kachel.index]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, onOrderChange, order, vorrat]);

  const zuruecknehmen = (stelle: number) => {
    if (disabled) return;
    onOrderChange(order.filter((_, i) => i !== stelle));
  };

  const zustand = result === null ? "offen" : result.correct ? "richtig" : "falsch";

  const zeilenKlassen = {
    offen: "border-messing/30",
    richtig: "border-treffer bg-treffer/10",
    falsch: "border-daneben bg-daneben/10 anim-wackeln",
  }[zustand];

  return (
    <div className="space-y-6">
      <p className="platte-klein bg-nacht-tief/60 px-4 py-3 text-xl sm:text-2xl">
        {exercise.sentence}
      </p>

      <div>
        <p className="font-display mb-2 text-xs tracking-[0.18em] text-pergament-matt">
          DEIN SATZ
        </p>
        <div
          className={[
            "platte-klein flex min-h-16 flex-wrap items-center gap-2 border-2 border-dashed p-3",
            zeilenKlassen,
          ].join(" ")}
          aria-label="Dein Satz"
        >
          {order.length === 0 ? (
            <span className="text-sm text-pergament-matt/70">
              Tippe die Wörter unten in der richtigen Reihenfolge an.
            </span>
          ) : (
            order.map((tileIndex, stelle) => (
              <button
                key={`${tileIndex}-${stelle}`}
                type="button"
                disabled={disabled}
                onClick={() => zuruecknehmen(stelle)}
                className={[
                  "platte-klein border-b-4 border-b-messing bg-stein-hell px-3 py-1.5 font-semibold transition",
                  disabled ? "cursor-default" : "hover:-translate-y-0.5 hover:bg-stein",
                ].join(" ")}
              >
                {exercise.tiles[tileIndex]}
              </button>
            ))
          )}
        </div>
      </div>

      {!disabled && (
        <div>
          <p className="font-display mb-2 text-xs tracking-[0.18em] text-pergament-matt">
            VORRAT · ZIFFERN LEGEN, RÜCKTASTE NIMMT ZURÜCK
          </p>
          <div className="flex flex-wrap gap-2">
            {vorrat.length === 0 ? (
              <span className="text-sm text-pergament-matt/70">Alle Wörter sind gelegt.</span>
            ) : (
              vorrat.map((kachel, stelle) => (
                <button
                  key={kachel.index}
                  type="button"
                  onClick={() => legen(kachel.index)}
                  className="platte-klein border-b-4 border-b-nacht-tief bg-stein-hell/70 px-3 py-1.5 font-semibold transition hover:-translate-y-0.5 hover:bg-stein-hell"
                >
                  {kachel.text}
                  {stelle < 9 && (
                    <span
                      className="ml-2 inline-grid h-5 w-5 place-items-center rounded-full bg-nacht-tief/70 align-middle text-[11px] text-pergament-matt"
                      aria-hidden="true"
                    >
                      {stelle + 1}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {result && !result.correct && (
        <p className="platte-klein bg-nacht-tief/60 px-4 py-3">
          <span className="font-display text-xs tracking-[0.18em] text-pergament-matt">
            RICHTIG WÄRE
          </span>
          <span className="mt-1 block text-lg">{result.solutionText}.</span>
        </p>
      )}
    </div>
  );
}
