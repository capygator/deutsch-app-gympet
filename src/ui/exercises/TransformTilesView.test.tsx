import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TransformTilesExercise } from "@/content/schema";
import { TransformTilesView } from "./TransformTilesView";

const aufgabe: TransformTilesExercise = {
  id: "zeitformen-gen-test",
  type: "transform-tiles",
  topicId: "zeitformen",
  skillTags: ["zeitform.perfekt"],
  difficulty: 2,
  prompt: "Setze den Satz ins Perfekt.",
  explanation: "Perfekt mit „sein“.",
  sentence: "Er geht nach Hause.",
  tiles: ["nach", "Er", "hat", "gegangen", "ist", "Hause"],
  solution: [1, 4, 0, 5, 3],
};

function zeile(): HTMLElement {
  return screen.getByLabelText("Dein Satz");
}

function vorrat(): HTMLElement {
  const abschnitt = screen.getByText(/^VORRAT/).parentElement;
  if (!abschnitt) throw new Error("Vorrat fehlt");
  return abschnitt;
}

describe("TransformTilesView", () => {
  it("zeigt den Ausgangssatz", () => {
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[]}
        onOrderChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );
    expect(screen.getByText("Er geht nach Hause.")).toBeInTheDocument();
  });

  it("legt eine angetippte Kachel in die Zeile", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[]}
        onOrderChange={onOrderChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(within(vorrat()).getByRole("button", { name: /^Er/ }));

    expect(onOrderChange).toHaveBeenCalledWith([1]);
  });

  it("hängt weitere Kacheln hinten an", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1]}
        onOrderChange={onOrderChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(within(vorrat()).getByRole("button", { name: /^ist/ }));

    expect(onOrderChange).toHaveBeenCalledWith([1, 4]);
  });

  it("nimmt eine Kachel aus der Zeile zurück", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1, 4]}
        onOrderChange={onOrderChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(within(zeile()).getByRole("button", { name: "Er" }));

    expect(onOrderChange).toHaveBeenCalledWith([4]);
  });

  it("zeigt gelegte Kacheln nicht mehr im Vorrat", () => {
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1]}
        onOrderChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );

    expect(within(vorrat()).queryByRole("button", { name: /^Er/ })).toBeNull();
    expect(within(zeile()).getByRole("button", { name: "Er" })).toBeInTheDocument();
  });

  it("nennt nach einem Fehler den richtigen Satz", () => {
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1, 2, 0, 5, 3]}
        onOrderChange={vi.fn()}
        result={{ type: "transform-tiles", correct: false, solutionText: "Er ist nach Hause gegangen" }}
        disabled
      />
    );

    expect(screen.getByText("Er ist nach Hause gegangen.")).toBeInTheDocument();
  });

  it("verrät den richtigen Satz nicht, wenn richtig gelegt wurde", () => {
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={aufgabe.solution}
        onOrderChange={vi.fn()}
        result={{ type: "transform-tiles", correct: true, solutionText: "Er ist nach Hause gegangen" }}
        disabled
      />
    );

    expect(screen.queryByText("RICHTIG WÄRE")).toBeNull();
  });

  it("reagiert nach der Prüfung nicht mehr auf Klicks", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1]}
        onOrderChange={onOrderChange}
        result={{ type: "transform-tiles", correct: false, solutionText: "Er ist nach Hause gegangen" }}
        disabled
      />
    );

    await userEvent.click(within(zeile()).getByRole("button", { name: "Er" }));

    expect(onOrderChange).not.toHaveBeenCalled();
  });
});

describe("TransformTilesView mit Tastatur", () => {
  it("legt die n-te Vorratskachel per Ziffer", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[]}
        onOrderChange={onOrderChange}
        result={null}
        disabled={false}
      />
    );

    // Vorrat in Anzeigereihenfolge: nach, Er, hat, gegangen, ist, Hause
    await userEvent.keyboard("2");

    expect(onOrderChange).toHaveBeenCalledWith([1]);
  });

  it("nimmt mit der Rücktaste die zuletzt gelegte Kachel zurück", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1, 4]}
        onOrderChange={onOrderChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("{Backspace}");

    expect(onOrderChange).toHaveBeenCalledWith([1]);
  });

  it("rührt sich nicht, wenn die Zeile leer ist", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[]}
        onOrderChange={onOrderChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("{Backspace}");

    expect(onOrderChange).not.toHaveBeenCalled();
  });

  it("reagiert nach der Prüfung nicht mehr auf Tasten", async () => {
    const onOrderChange = vi.fn();
    render(
      <TransformTilesView
        exercise={aufgabe}
        order={[1]}
        onOrderChange={onOrderChange}
        result={{ type: "transform-tiles", correct: false, solutionText: "Er ist nach Hause gegangen" }}
        disabled
      />
    );

    await userEvent.keyboard("1{Backspace}");

    expect(onOrderChange).not.toHaveBeenCalled();
  });
});
