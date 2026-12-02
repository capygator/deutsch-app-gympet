import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exerciseById } from "@/content/bank";
import type { TapClassifyExercise } from "@/content/schema";
import { TapClassifyView } from "./TapClassifyView";

function fixture(): TapClassifyExercise {
  // "Die Ritter verteidigen die Burg ." mit den Kategorien Nomen und Verb.
  const exercise = exerciseById("wortarten-009");
  if (!exercise || exercise.type !== "tap-classify") throw new Error("Testaufgabe fehlt");
  return exercise;
}

describe("TapClassifyView", () => {
  it("ordnet ein Wort dem aktiven Siegel zu", async () => {
    const exercise = fixture();
    const onAssignmentsChange = vi.fn();
    render(
      <TapClassifyView
        exercise={exercise}
        assignments={[]}
        onAssignmentsChange={onAssignmentsChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Ritter" }));

    expect(onAssignmentsChange).toHaveBeenCalledWith([{ tokenIndex: 1, categoryId: "nomen" }]);
  });

  it("wählt ein Siegel mit der Zifferntaste", async () => {
    const exercise = fixture();
    const onAssignmentsChange = vi.fn();
    render(
      <TapClassifyView
        exercise={exercise}
        assignments={[]}
        onAssignmentsChange={onAssignmentsChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("2");
    await userEvent.click(screen.getByRole("button", { name: "verteidigen" }));

    expect(onAssignmentsChange).toHaveBeenCalledWith([{ tokenIndex: 2, categoryId: "verb" }]);
  });

  it("nimmt eine Markierung mit demselben Siegel zurück", async () => {
    const exercise = fixture();
    const onAssignmentsChange = vi.fn();
    render(
      <TapClassifyView
        exercise={exercise}
        assignments={[{ tokenIndex: 1, categoryId: "nomen" }]}
        onAssignmentsChange={onAssignmentsChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Ritter" }));

    expect(onAssignmentsChange).toHaveBeenCalledWith([]);
  });

  it("macht Satzzeichen nicht anklickbar", () => {
    render(
      <TapClassifyView
        exercise={fixture()}
        assignments={[]}
        onAssignmentsChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );

    expect(screen.queryByRole("button", { name: "." })).toBeNull();
  });

  it("reagiert nach der Prüfung nicht mehr auf Klicks", async () => {
    const onAssignmentsChange = vi.fn();
    render(
      <TapClassifyView
        exercise={fixture()}
        assignments={[]}
        onAssignmentsChange={onAssignmentsChange}
        result={{ type: "tap-classify", correct: false, wrongTokenIndices: [0], missingTokenIndices: [1] }}
        disabled
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Ritter" }));

    expect(onAssignmentsChange).not.toHaveBeenCalled();
  });
});
