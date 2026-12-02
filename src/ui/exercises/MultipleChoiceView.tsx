/**
 * Auswahlaufgabe. Bedienbar mit Maus und mit den Ziffern 1-4.
 */

import { useEffect } from "react";
import type { MultipleChoiceExercise } from "@/content/schema";
import type { MultipleChoiceResult } from "@/engine/grade";

export type MultipleChoiceViewProps = {
  exercise: MultipleChoiceExercise;
  selectedOptionId: string | null;
  onSelect(optionId: string): void;
  result: MultipleChoiceResult | null;
  disabled: boolean;
};

export function MultipleChoiceView({
  exercise,
  selectedOptionId,
  onSelect,
  result,
  disabled,
}: MultipleChoiceViewProps) {
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const index = Number.parseInt(event.key, 10) - 1;
      const option = exercise.options[index];
      if (option) {
        onSelect(option.id);
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, exercise.options, onSelect]);

  return (
    <ul className="space-y-2.5">
      {exercise.options.map((option, index) => {
        const selected = option.id === selectedOptionId;
        const isCorrect = result?.correctOptionId === option.id;

        // Genau eine Zustandsklasse, nie mehrere Hintergründe gleichzeitig.
        const state = result
          ? isCorrect
            ? "richtig"
            : selected
              ? "daneben"
              : "neutral"
          : selected
            ? "gewählt"
            : "neutral";

        const stateClass = {
          neutral: "bg-nacht-tief/70",
          gewählt: "bg-stein-hell ring-2 ring-messing",
          richtig: "bg-treffer/20 ring-2 ring-treffer",
          daneben: "bg-daneben/20 ring-2 ring-daneben anim-wackeln",
        }[state];

        // Nach dem Prüfen tritt die Ziffer zurück und macht dem Urteil Platz -
        // wie bei den Kachel-Aufgaben. Eine Tönung allein ist zu wenig: Das
        // Urteil ist die Rückmeldung, die nicht untergehen darf, und es darf
        // nicht allein an der Farbe hängen.
        const urteil = state === "richtig" ? "richtig" : state === "daneben" ? "falsch" : null;

        return (
          <li key={option.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(option.id)}
              aria-pressed={selected}
              {...(urteil ? { "data-state": urteil } : {})}
              {...(urteil ? { "aria-label": `${option.text} – ${urteil}` } : {})}
              className={[
                "platte-klein flex w-full items-center gap-3 px-4 py-3 text-left text-lg transition",
                stateClass,
                disabled ? "cursor-default" : "hover:bg-stein-hell",
              ].join(" ")}
            >
              {urteil ? (
                <span
                  className="font-display platte-klein grid h-7 w-7 shrink-0 place-items-center text-sm font-bold text-nacht"
                  style={{
                    backgroundColor:
                      urteil === "richtig" ? "var(--color-treffer)" : "var(--color-daneben)",
                  }}
                  aria-hidden="true"
                >
                  {urteil === "richtig" ? "✓" : "✗"}
                </span>
              ) : (
                <span
                  className={[
                    "font-display grid h-7 w-7 shrink-0 place-items-center text-sm platte-klein",
                    selected ? "bg-messing text-nacht" : "bg-stein-hell text-pergament-matt",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
              )}
              <span>{option.text}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
