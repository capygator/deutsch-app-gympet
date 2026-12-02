import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exerciseById } from "@/engine/exerciseBank";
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

    await userEvent.click(screen.getByRole("button", { name: /^Ritter/ }));

    expect(onAssignmentsChange).not.toHaveBeenCalled();
  });
});

describe("TapClassifyView nach der Prüfung", () => {
  // Der Satz aus dem gemeldeten Beispiel: alles richtig bis auf „in".
  function grossesBeispiel(): TapClassifyExercise {
    const exercise = exerciseById("wortarten-016");
    if (!exercise || exercise.type !== "tap-classify") throw new Error("Testaufgabe fehlt");
    return exercise;
  }

  function zeigeErgebnisOhneIn() {
    const exercise = grossesBeispiel();
    const ohneIn = exercise.solution.filter((entry) => entry.tokenIndex !== 6);

    render(
      <TapClassifyView
        exercise={exercise}
        assignments={ohneIn}
        onAssignmentsChange={vi.fn()}
        result={{
          type: "tap-classify",
          correct: false,
          wrongTokenIndices: [],
          missingTokenIndices: [6],
        }}
        disabled
      />
    );
  }

  it("zeigt die richtig zugeordneten Wörter als richtig", () => {
    zeigeErgebnisOhneIn();
    for (const wort of ["tapfere", "Held", "zieht", "ohne", "Angst", "Schlacht"]) {
      expect(screen.getByRole("button", { name: new RegExp(`^${wort}`) })).toHaveAttribute(
        "data-state",
        "richtig"
      );
    }
  });

  it("zeigt allein das vergessene Wort als falsch", () => {
    zeigeErgebnisOhneIn();
    const falsche = screen
      .getAllByRole("button")
      .filter((button) => button.getAttribute("data-state") === "fehlt");

    expect(falsche).toHaveLength(1);
    expect(falsche[0]).toHaveAccessibleName(/^in/);
  });

  it("lässt nicht zugeordnete Wörter neutral", () => {
    zeigeErgebnisOhneIn();
    expect(screen.getByRole("button", { name: /^Der/ })).not.toHaveAttribute("data-state");
    expect(screen.getByRole("button", { name: /^die/ })).not.toHaveAttribute("data-state");
  });

  it("markiert eine falsche Zuordnung als falsch", () => {
    const exercise = grossesBeispiel();
    render(
      <TapClassifyView
        exercise={exercise}
        assignments={[{ tokenIndex: 0, categoryId: "nomen" }]}
        onAssignmentsChange={vi.fn()}
        result={{
          type: "tap-classify",
          correct: false,
          wrongTokenIndices: [0],
          missingTokenIndices: [1, 2, 3, 4, 5, 6, 8],
        }}
        disabled
      />
    );

    expect(screen.getByRole("button", { name: /^Der/ })).toHaveAttribute("data-state", "falsch");
  });

  it("benennt das Urteil auch ohne Farbe im Namen des Knopfes", () => {
    zeigeErgebnisOhneIn();
    expect(screen.getByRole("button", { name: /^tapfere/ })).toHaveAccessibleName(/richtig/);
    expect(screen.getByRole("button", { name: /^in/ })).toHaveAccessibleName(/vergessen/);
  });
});
