/**
 * Lückentext mit Auswahlkacheln.
 *
 * Der Satz läuft durch, die Lücken sind anklickbare Felder. Eine Kachel aus dem
 * Vorrat füllt die aktive Lücke; ein Klick auf eine gefüllte Lücke leert sie
 * wieder. Der Vorrat ist für alle Lücken gemeinsam und enthält mindestens eine
 * überzählige Kachel.
 */

import { useEffect, useState } from "react";
import { isPunctuationToken } from "@/content/tokens";
import type { ClozeTilesExercise } from "@/content/schema";
import type { ClozeTilesResult } from "@/engine/grade";

export type ClozeTilesViewProps = {
  exercise: ClozeTilesExercise;
  /** Gewählte Kachel je Lücke; null heißt leer. */
  filled: (number | null)[];
  onFilledChange(next: (number | null)[]): void;
  result: ClozeTilesResult | null;
  disabled: boolean;
};

export function ClozeTilesView({
  exercise,
  filled,
  onFilledChange,
  result,
  disabled,
}: ClozeTilesViewProps) {
  const anzahl = exercise.solution.length;
  const stand: (number | null)[] = Array.from({ length: anzahl }, (_, i) => filled[i] ?? null);

  const [aktiv, setAktiv] = useState(0);

  const ersteLeere = () => {
    const index = stand.findIndex((wert) => wert === null);
    return index === -1 ? 0 : index;
  };

  const belegen = (optionIndex: number) => {
    if (disabled) return;
    const ziel = stand[aktiv] === null ? aktiv : ersteLeere();
    const neu = [...stand];
    neu[ziel] = optionIndex;
    onFilledChange(neu);

    const naechste = neu.findIndex((wert) => wert === null);
    setAktiv(naechste === -1 ? ziel : naechste);
  };

  const leeren = (luecke: number) => {
    if (disabled) return;
    const neu = [...stand];
    neu[luecke] = null;
    onFilledChange(neu);
    setAktiv(luecke);
  };

  // Ziffern wählen die Kachel, Rücktaste leert die aktive Lücke.
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Backspace") {
        event.preventDefault();
        leeren(aktiv);
        return;
      }
      const stelle = Number.parseInt(event.key, 10) - 1;
      if (stelle >= 0 && stelle < exercise.options.length) {
        event.preventDefault();
        belegen(stelle);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const urteil = (luecke: number): "richtig" | "falsch" | null => {
    if (!result) return null;
    return result.wrongGaps.includes(luecke) ? "falsch" : "richtig";
  };

  const vergeben = new Set(stand.filter((wert): wert is number => wert !== null));

  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-3 text-2xl leading-relaxed sm:text-3xl">
        {exercise.segments.map((teil, index) => (
          <span key={`teil-${index}`} className="contents">
            {teil.length > 0 && (
              // Reine Satzzeichen rücken an das Wort davor heran, sonst stünde
              // der Punkt mit Leerzeichen hinter der Lücke.
              <span className={isPunctuationToken(teil) ? "-ml-2" : undefined}>{teil}</span>
            )}
            {index < anzahl && (
              <Luecke
                nummer={index}
                text={stand[index] === null ? null : (exercise.options[stand[index]!] ?? null)}
                aktiv={!disabled && index === aktiv}
                urteil={urteil(index)}
                disabled={disabled}
                onClick={() => (stand[index] === null ? setAktiv(index) : leeren(index))}
              />
            )}
          </span>
        ))}
      </p>

      {!disabled && (
        <div>
          <p className="font-display mb-2 text-xs tracking-[0.18em] text-pergament-matt">
            {anzahl > 1 ? "KACHELN FÜR DIE LÜCKEN" : "KACHELN"} · ZIFFERN WÄHLEN
          </p>
          <div className="flex flex-wrap gap-2">
            {exercise.options.map((text, index) => (
              <button
                key={index}
                type="button"
                disabled={vergeben.has(index)}
                onClick={() => belegen(index)}
                className={[
                  "platte-klein border-b-4 px-3 py-1.5 font-semibold transition",
                  vergeben.has(index)
                    ? "cursor-default border-b-nacht-tief bg-nacht-tief/40 text-pergament-matt/40"
                    : "border-b-nacht-tief bg-stein-hell/70 hover:-translate-y-0.5 hover:bg-stein-hell",
                ].join(" ")}
              >
                {text}
                {index < 9 && (
                  <span
                    className="ml-2 inline-grid h-5 w-5 place-items-center rounded-full bg-nacht-tief/70 align-middle text-[11px] text-pergament-matt"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {result && !result.correct && (
        <p className="platte-klein bg-nacht-tief/60 px-4 py-3">
          <span className="font-display text-xs tracking-[0.18em] text-pergament-matt">
            {result.solutionTexts.length > 1 ? "RICHTIG WÄREN" : "RICHTIG WÄRE"}
          </span>
          <span className="mt-1 block text-lg">{result.solutionTexts.join(" · ")}</span>
        </p>
      )}
    </div>
  );
}

function Luecke({
  nummer,
  text,
  aktiv,
  urteil,
  disabled,
  onClick,
}: {
  nummer: number;
  text: string | null;
  aktiv: boolean;
  urteil: "richtig" | "falsch" | null;
  disabled: boolean;
  onClick: () => void;
}) {
  const klassen = urteil
    ? urteil === "richtig"
      ? "border-b-treffer bg-treffer/20 text-treffer"
      : "border-b-daneben bg-daneben/20 text-daneben anim-wackeln"
    : aktiv
      ? "border-b-messing bg-stein-hell ring-2 ring-messing"
      : "border-b-messing/50 bg-nacht-tief/70";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={
        text === null ? `Lücke ${nummer + 1}, leer` : `Lücke ${nummer + 1}: ${text}`
      }
      className={[
        "platte-klein min-w-24 border-b-4 px-3 py-1.5 font-semibold transition",
        klassen,
        disabled ? "cursor-default" : "hover:-translate-y-0.5",
      ].join(" ")}
    >
      {text ?? "   "}
    </button>
  );
}
