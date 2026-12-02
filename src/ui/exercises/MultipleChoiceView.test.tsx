import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exerciseById } from "@/engine/exerciseBank";
import type { MultipleChoiceExercise } from "@/content/schema";
import { MultipleChoiceView } from "./MultipleChoiceView";

function fixture(): MultipleChoiceExercise {
  const exercise = exerciseById("wortarten-019");
  if (!exercise || exercise.type !== "multiple-choice") throw new Error("Testaufgabe fehlt");
  return exercise;
}

describe("MultipleChoiceView", () => {
  it("meldet die angeklickte Option", async () => {
    const onSelect = vi.fn();
    render(
      <MultipleChoiceView
        exercise={fixture()}
        selectedOptionId={null}
        onSelect={onSelect}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /Adverb/ }));

    expect(onSelect).toHaveBeenCalledWith("b");
  });

  it("wählt eine Option mit der Zifferntaste", async () => {
    const onSelect = vi.fn();
    render(
      <MultipleChoiceView
        exercise={fixture()}
        selectedOptionId={null}
        onSelect={onSelect}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("3");

    expect(onSelect).toHaveBeenCalledWith("c");
  });

  it("markiert die gewählte Option", () => {
    render(
      <MultipleChoiceView
        exercise={fixture()}
        selectedOptionId="b"
        onSelect={vi.fn()}
        result={null}
        disabled={false}
      />
    );

    expect(screen.getByRole("button", { name: /Adverb/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("stellt das Urteil nicht allein über die Farbe dar", () => {
    render(
      <MultipleChoiceView
        exercise={fixture()}
        selectedOptionId="a"
        onSelect={vi.fn()}
        result={{ type: "multiple-choice", correct: false, correctOptionId: "b" }}
        disabled
      />
    );

    // Die gewählte Option ist falsch, die richtige steht daneben. Beides muss
    // im Namen des Knopfes stehen - eine Tönung allein ist zu wenig.
    const gewaehlt = screen.getByRole("button", { name: /– falsch$/ });
    const richtige = screen.getByRole("button", { name: /– richtig$/ });

    expect(gewaehlt).toHaveAttribute("data-state", "falsch");
    expect(richtige).toHaveAttribute("data-state", "richtig");
    // Und sichtbar als Zeichen, nicht nur als Hintergrund.
    expect(gewaehlt).toHaveTextContent("✗");
    expect(richtige).toHaveTextContent("✓");
  });

  it("lässt die Ziffern stehen, solange nicht geprüft ist", () => {
    render(
      <MultipleChoiceView
        exercise={fixture()}
        selectedOptionId="a"
        onSelect={vi.fn()}
        result={null}
        disabled={false}
      />
    );

    expect(screen.queryByText("✓")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Adverb/ })).toHaveTextContent("2");
  });

  it("nimmt nach der Prüfung keine Auswahl mehr an", async () => {
    const onSelect = vi.fn();
    render(
      <MultipleChoiceView
        exercise={fixture()}
        selectedOptionId="a"
        onSelect={onSelect}
        result={{ type: "multiple-choice", correct: false, correctOptionId: "b" }}
        disabled
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /Adverb/ }));
    await userEvent.keyboard("1");

    expect(onSelect).not.toHaveBeenCalled();
  });
});
