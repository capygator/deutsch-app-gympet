/**
 * Wort-Tafeln mit Siegel.
 *
 * Bedienung: ein Siegel aus der Leiste wählen (Maus oder Ziffern 1-5), dann
 * Wörter antippen. Ein zweiter Klick mit demselben Siegel nimmt die Markierung
 * zurück - genau wie grade() es auswertet (die letzte Zuordnung gilt).
 */

import { useEffect, useState } from "react";
import type { TapClassifyExercise } from "@/content/schema";
import { isPunctuationToken } from "@/content/tokens";
import type { TapClassifyResult, TokenAssignment } from "@/engine/grade";
import { categoryColor } from "@/ui/categoryColors";

export type TapClassifyViewProps = {
  exercise: TapClassifyExercise;
  assignments: TokenAssignment[];
  onAssignmentsChange(next: TokenAssignment[]): void;
  result: TapClassifyResult | null;
  disabled: boolean;
};

export function TapClassifyView({
  exercise,
  assignments,
  onAssignmentsChange,
  result,
  disabled,
}: TapClassifyViewProps) {
  const [activeCategory, setActiveCategory] = useState(exercise.categories[0]?.id ?? "");

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const index = Number.parseInt(event.key, 10) - 1;
      const category = exercise.categories[index];
      if (category) {
        setActiveCategory(category.id);
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, exercise.categories]);

  const assignedCategory = (tokenIndex: number) =>
    assignments.find((entry) => entry.tokenIndex === tokenIndex)?.categoryId;

  const toggleToken = (tokenIndex: number) => {
    if (disabled || activeCategory === "") return;
    const existing = assignedCategory(tokenIndex);
    const without = assignments.filter((entry) => entry.tokenIndex !== tokenIndex);
    onAssignmentsChange(
      existing === activeCategory ? without : [...without, { tokenIndex, categoryId: activeCategory }]
    );
  };

  const verdict = (tokenIndex: number): "richtig" | "falsch" | "fehlt" | null => {
    if (!result) return null;
    if (result.wrongTokenIndices.includes(tokenIndex)) return "falsch";
    if (result.missingTokenIndices.includes(tokenIndex)) return "fehlt";
    return assignedCategory(tokenIndex) ? "richtig" : null;
  };

  const showSingleCategoryHint = exercise.categories.length === 1;

  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-3 text-2xl leading-relaxed sm:text-3xl">
        {exercise.tokens.map((token, tokenIndex) => {
          if (isPunctuationToken(token)) {
            return (
              <span key={tokenIndex} className="text-pergament-matt">
                {token}
              </span>
            );
          }

          const categoryId = assignedCategory(tokenIndex);
          const state = verdict(tokenIndex);
          const color = categoryId ? categoryColor(categoryId) : undefined;

          return (
            <button
              key={tokenIndex}
              type="button"
              disabled={disabled}
              onClick={() => toggleToken(tokenIndex)}
              aria-pressed={categoryId !== undefined}
              className={[
                "platte-klein border-b-4 px-3 py-1.5 font-semibold transition",
                categoryId ? "bg-nacht-tief/80" : "border-b-nacht-tief bg-stein-hell/70",
                disabled ? "cursor-default" : "hover:-translate-y-0.5 hover:bg-stein-hell",
                state === "falsch"
                  ? "ring-2 ring-daneben anim-wackeln"
                  : state === "fehlt"
                    ? "ring-2 ring-messing"
                    : state === "richtig"
                      ? "ring-2 ring-treffer"
                      : "",
              ].join(" ")}
              style={color ? { borderBottomColor: color, color } : undefined}
            >
              {token}
              {categoryId && (
                // Innerhalb der Tafel, nicht daneben: das clip-path der Tafel
                // würde ein ueberstehendes Abzeichen abschneiden. Die Ziffer
                // ergänzt die Farbe für alle, die Farben schlecht trennen.
                <span
                  className="anim-stempel ml-2 inline-grid h-5 w-5 place-items-center rounded-full align-middle text-[11px] font-bold text-nacht"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                >
                  {exercise.categories.findIndex((category) => category.id === categoryId) + 1}
                </span>
              )}
            </button>
          );
        })}
      </p>

      <div>
        <p className="font-display mb-2 text-xs tracking-[0.18em] text-pergament-matt">
          {showSingleCategoryHint ? "SIEGEL" : "SIEGEL WÄHLEN, DANN WÖRTER ANTIPPEN"}
        </p>
        <div className="flex flex-wrap gap-2">
          {exercise.categories.map((category, index) => {
            const active = category.id === activeCategory;
            const color = categoryColor(category.id);
            return (
              <button
                key={category.id}
                type="button"
                disabled={disabled}
                onClick={() => setActiveCategory(category.id)}
                className={[
                  "platte-klein flex items-center gap-2 px-3 py-2 text-sm font-semibold transition",
                  active ? "text-nacht" : "text-pergament",
                  disabled ? "cursor-default opacity-70" : "",
                ].join(" ")}
                style={
                  active
                    ? { backgroundColor: color }
                    : { backgroundColor: "var(--color-nacht-tief)", boxShadow: `inset 0 -3px 0 ${color}` }
                }
              >
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: active ? "var(--color-nacht)" : color,
                    color: active ? color : "var(--color-nacht)",
                  }}
                >
                  {index + 1}
                </span>
                {category.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
