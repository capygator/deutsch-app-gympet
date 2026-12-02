/**
 * Wörter in Kategorien einsortieren.
 *
 * Bedienung wie bei den Wort-Tafeln: erst einen Eimer wählen (Maus oder
 * Zifferntaste), dann Wörter antippen. Das ist bewusst dieselbe Geste - wer
 * die Siegel kennt, kennt auch das hier.
 *
 * Unterschied zu tap-classify: Hier gibt es keinen Satz und keinen Kontext,
 * sondern eine Wortliste, und **jedes** Wort muss einsortiert werden.
 */

import { useEffect, useState } from "react";
import type { BucketSortExercise } from "@/content/schema";
import type { BucketSortResult } from "@/engine/grade";
import { categoryColor } from "@/ui/categoryColors";

export type BucketSortViewProps = {
  exercise: BucketSortExercise;
  /** Eimer je Wort; null heißt: noch nicht einsortiert. */
  placed: (string | null)[];
  onPlacedChange(next: (string | null)[]): void;
  result: BucketSortResult | null;
  disabled: boolean;
};

export function BucketSortView({
  exercise,
  placed,
  onPlacedChange,
  result,
  disabled,
}: BucketSortViewProps) {
  const [aktiv, setAktiv] = useState(exercise.buckets[0]?.id ?? "");

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const index = Number.parseInt(event.key, 10) - 1;
      const bucket = exercise.buckets[index];
      if (bucket) {
        setAktiv(bucket.id);
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, exercise.buckets]);

  const stand: (string | null)[] = exercise.items.map((_, i) => placed[i] ?? null);

  const einsortieren = (stelle: number) => {
    if (disabled || aktiv === "") return;
    const neu = [...stand];
    neu[stelle] = neu[stelle] === aktiv ? null : aktiv;
    onPlacedChange(neu);
  };

  const urteil = (stelle: number): "richtig" | "falsch" | null => {
    if (!result) return null;
    return result.wrongItems.includes(stelle) ? "falsch" : "richtig";
  };

  const offen = stand.filter((wert) => wert === null).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display mb-2 text-xs tracking-[0.18em] text-pergament-matt">
          EIMER WÄHLEN, DANN WÖRTER ANTIPPEN
        </p>
        <div className="flex flex-wrap gap-2">
          {exercise.buckets.map((bucket, index) => {
            const istAktiv = bucket.id === aktiv;
            const farbe = categoryColor(bucket.id);
            return (
              <button
                key={bucket.id}
                type="button"
                disabled={disabled}
                onClick={() => setAktiv(bucket.id)}
                aria-pressed={istAktiv}
                className={[
                  "platte-klein flex items-center gap-2 px-3 py-2 text-sm font-semibold transition",
                  istAktiv ? "text-nacht" : "text-pergament",
                  disabled ? "cursor-default opacity-70" : "",
                ].join(" ")}
                style={
                  istAktiv
                    ? { backgroundColor: farbe }
                    : { backgroundColor: "var(--color-nacht-tief)", boxShadow: `inset 0 -3px 0 ${farbe}` }
                }
              >
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: istAktiv ? "var(--color-nacht)" : farbe,
                    color: istAktiv ? farbe : "var(--color-nacht)",
                  }}
                >
                  {index + 1}
                </span>
                {bucket.label}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="flex flex-wrap gap-2">
        {exercise.items.map((wort, stelle) => {
          const eimer = stand[stelle];
          const zustand = urteil(stelle);
          const farbe = eimer ? categoryColor(eimer) : undefined;
          const nummer = eimer
            ? exercise.buckets.findIndex((bucket) => bucket.id === eimer) + 1
            : null;

          return (
            <li key={`${wort}-${stelle}`}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => einsortieren(stelle)}
                aria-pressed={eimer !== null}
                {...(zustand ? { "data-state": zustand } : {})}
                {...(zustand
                  ? { "aria-label": `${wort} – ${zustand === "richtig" ? "richtig" : "falsch"}` }
                  : {})}
                className={[
                  "platte-klein border-b-4 px-3 py-2 text-lg font-semibold transition",
                  zustand === "richtig"
                    ? "border-b-treffer bg-treffer/20 text-treffer ring-1 ring-treffer"
                    : zustand === "falsch"
                      ? "border-b-daneben bg-daneben/20 text-daneben ring-1 ring-daneben anim-wackeln"
                      : eimer
                        ? "bg-nacht-tief/80"
                        : "border-b-nacht-tief bg-stein-hell/70",
                  disabled ? "cursor-default" : "hover:-translate-y-0.5 hover:bg-stein-hell",
                ].join(" ")}
                style={!zustand && farbe ? { borderBottomColor: farbe, color: farbe } : undefined}
              >
                {wort}
                {zustand ? (
                  <span
                    className="ml-2 inline-grid h-5 w-5 place-items-center rounded-full align-middle text-[11px] font-bold text-nacht"
                    style={{
                      backgroundColor:
                        zustand === "richtig" ? "var(--color-treffer)" : "var(--color-daneben)",
                    }}
                    aria-hidden="true"
                  >
                    {zustand === "richtig" ? "✓" : "✗"}
                  </span>
                ) : (
                  nummer !== null && (
                    <span
                      className="anim-stempel ml-2 inline-grid h-5 w-5 place-items-center rounded-full align-middle text-[11px] font-bold text-nacht"
                      style={{ backgroundColor: farbe }}
                      aria-hidden="true"
                    >
                      {nummer}
                    </span>
                  )
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {!disabled && offen > 0 && (
        <p className="text-sm text-pergament-matt">
          Noch {offen} {offen === 1 ? "Wort" : "Wörter"} ohne Eimer.
        </p>
      )}
    </div>
  );
}
