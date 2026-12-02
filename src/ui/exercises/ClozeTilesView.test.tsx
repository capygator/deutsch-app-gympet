import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ClozeTilesExercise } from "@/content/schema";
import { ClozeTilesView } from "./ClozeTilesView";

const aufgabe: ClozeTilesExercise = {
  id: "pronomen-cl-test",
  type: "cloze-tiles",
  topicId: "pronomen",
  skillTags: ["pronomen.personal"],
  difficulty: 2,
  prompt: "Setze das richtige Personalpronomen ein.",
  explanation: "Nach „sehen“ steht der Akkusativ.",
  segments: ["Ich sehe", "."],
  options: ["er", "ihn", "ihm"],
  solution: [1],
};

describe("ClozeTilesView", () => {
  it("zeigt den Satz mit leerer Lücke", () => {
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[null]}
        onFilledChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );
    expect(screen.getByText("Ich sehe")).toBeInTheDocument();
    expect(screen.getByLabelText("Lücke 1, leer")).toBeInTheDocument();
  });

  it("füllt die Lücke mit der angetippten Kachel", async () => {
    const onFilledChange = vi.fn();
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[null]}
        onFilledChange={onFilledChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /^ihn/ }));

    expect(onFilledChange).toHaveBeenCalledWith([1]);
  });

  it("leert eine gefüllte Lücke beim Antippen", async () => {
    const onFilledChange = vi.fn();
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[1]}
        onFilledChange={onFilledChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByLabelText("Lücke 1: ihn"));

    expect(onFilledChange).toHaveBeenCalledWith([null]);
  });

  it("sperrt eine bereits vergebene Kachel", () => {
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[1]}
        onFilledChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );
    expect(screen.getByRole("button", { name: /^ihn/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^er/ })).toBeEnabled();
  });

  it("nennt nach einem Fehler das richtige Wort", () => {
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[2]}
        onFilledChange={vi.fn()}
        result={{ type: "cloze-tiles", correct: false, wrongGaps: [0], solutionTexts: ["ihn"] }}
        disabled
      />
    );
    expect(screen.getByText("RICHTIG WÄRE")).toBeInTheDocument();
    expect(screen.getByText("ihn")).toBeInTheDocument();
  });

  it("verrät bei richtiger Antwort nichts", () => {
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[1]}
        onFilledChange={vi.fn()}
        result={{ type: "cloze-tiles", correct: true, wrongGaps: [], solutionTexts: ["ihn"] }}
        disabled
      />
    );
    expect(screen.queryByText("RICHTIG WÄRE")).toBeNull();
  });

  it("reagiert nach der Prüfung nicht mehr auf Klicks", async () => {
    const onFilledChange = vi.fn();
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[1]}
        onFilledChange={onFilledChange}
        result={{ type: "cloze-tiles", correct: true, wrongGaps: [], solutionTexts: ["ihn"] }}
        disabled
      />
    );

    await userEvent.click(screen.getByLabelText("Lücke 1: ihn"));

    expect(onFilledChange).not.toHaveBeenCalled();
  });
});

describe("ClozeTilesView mit Tastatur", () => {
  it("wählt die Kachel per Ziffer", async () => {
    const onFilledChange = vi.fn();
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[null]}
        onFilledChange={onFilledChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("2");

    expect(onFilledChange).toHaveBeenCalledWith([1]);
  });

  it("leert die Lücke mit der Rücktaste", async () => {
    const onFilledChange = vi.fn();
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[1]}
        onFilledChange={onFilledChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("{Backspace}");

    expect(onFilledChange).toHaveBeenCalledWith([null]);
  });

  it("reagiert nach der Prüfung nicht mehr auf Tasten", async () => {
    const onFilledChange = vi.fn();
    render(
      <ClozeTilesView
        exercise={aufgabe}
        filled={[1]}
        onFilledChange={onFilledChange}
        result={{ type: "cloze-tiles", correct: true, wrongGaps: [], solutionTexts: ["ihn"] }}
        disabled
      />
    );

    await userEvent.keyboard("1{Backspace}");

    expect(onFilledChange).not.toHaveBeenCalled();
  });
});
