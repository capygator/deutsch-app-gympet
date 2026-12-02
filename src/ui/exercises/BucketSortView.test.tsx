import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BucketSortExercise } from "@/content/schema";
import { BucketSortView } from "./BucketSortView";

const aufgabe: BucketSortExercise = {
  id: "adverbien-bs-test",
  type: "bucket-sort",
  topicId: "adverbien",
  skillTags: ["adverb.temporal", "adverb.lokal"],
  difficulty: 1,
  prompt: "Sortiere die Adverbien nach Zeit und Ort.",
  explanation: "Zeit antwortet auf „Wann?“, Ort auf „Wo?“.",
  items: ["gestern", "hier", "morgen"],
  buckets: [
    { id: "temporal", label: "Zeit" },
    { id: "lokal", label: "Ort" },
  ],
  solution: ["temporal", "lokal", "temporal"],
};

describe("BucketSortView", () => {
  it("zeigt alle Wörter und Eimer", () => {
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={[null, null, null]}
        onPlacedChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );
    for (const wort of aufgabe.items) {
      expect(screen.getByRole("button", { name: wort })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: /Zeit/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ort/ })).toBeInTheDocument();
  });

  it("sortiert ein Wort in den aktiven Eimer", async () => {
    const onPlacedChange = vi.fn();
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={[null, null, null]}
        onPlacedChange={onPlacedChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "gestern" }));

    expect(onPlacedChange).toHaveBeenCalledWith(["temporal", null, null]);
  });

  it("wechselt den Eimer per Zifferntaste", async () => {
    const onPlacedChange = vi.fn();
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={[null, null, null]}
        onPlacedChange={onPlacedChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.keyboard("2");
    await userEvent.click(screen.getByRole("button", { name: "hier" }));

    expect(onPlacedChange).toHaveBeenCalledWith([null, "lokal", null]);
  });

  it("nimmt die Zuordnung mit demselben Eimer zurück", async () => {
    const onPlacedChange = vi.fn();
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={["temporal", null, null]}
        onPlacedChange={onPlacedChange}
        result={null}
        disabled={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "gestern" }));

    expect(onPlacedChange).toHaveBeenCalledWith([null, null, null]);
  });

  it("nennt die Zahl der offenen Wörter", () => {
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={["temporal", null, null]}
        onPlacedChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );
    expect(screen.getByText(/Noch 2 Wörter ohne Eimer/)).toBeInTheDocument();
  });

  it("beugt die Einzahl richtig", () => {
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={["temporal", "lokal", null]}
        onPlacedChange={vi.fn()}
        result={null}
        disabled={false}
      />
    );
    expect(screen.getByText(/Noch 1 Wort ohne Eimer/)).toBeInTheDocument();
  });

  it("markiert nach der Prüfung richtig und falsch getrennt", () => {
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={["temporal", "temporal", "temporal"]}
        onPlacedChange={vi.fn()}
        result={{ type: "bucket-sort", correct: false, wrongItems: [1] }}
        disabled
      />
    );

    expect(screen.getByRole("button", { name: /^gestern/ })).toHaveAttribute("data-state", "richtig");
    expect(screen.getByRole("button", { name: /^hier/ })).toHaveAttribute("data-state", "falsch");
    expect(screen.getByRole("button", { name: /^morgen/ })).toHaveAttribute("data-state", "richtig");
  });

  it("reagiert nach der Prüfung nicht mehr auf Klicks", async () => {
    const onPlacedChange = vi.fn();
    render(
      <BucketSortView
        exercise={aufgabe}
        placed={["temporal", "lokal", "temporal"]}
        onPlacedChange={onPlacedChange}
        result={{ type: "bucket-sort", correct: true, wrongItems: [] }}
        disabled
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /^gestern/ }));

    expect(onPlacedChange).not.toHaveBeenCalled();
  });
});
