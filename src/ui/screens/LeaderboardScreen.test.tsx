import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import type { Run } from "@/progress/save";
import { LeaderboardScreen } from "./LeaderboardScreen";
import { pointsToClear } from "@/progress/actions";

function renderMit(runs: Run[]) {
  const save = { ...createNewSave(), runs };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  return render(
    <GameProvider>
      <MemoryRouter>
        <LeaderboardScreen />
      </MemoryRouter>
    </GameProvider>
  );
}

const lauf = (points: number, at: string, topicId: Run["topicId"] = "wortarten"): Run => ({
  at,
  topicId,
  points,
  total: 8,
});

describe("pointsToClear", () => {
  it("verlangt 6 Punkte bei 8 Aufgaben", () => {
    expect(pointsToClear(8)).toBe(6);
  });

  it("rundet auf, damit die Schwelle nie zu niedrig liegt", () => {
    expect(pointsToClear(4)).toBe(3);
    expect(pointsToClear(10)).toBe(8);
  });
});

describe("LeaderboardScreen", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("zeigt leere Regionen als noch nicht gespielt", () => {
    renderMit([]);
    expect(screen.getAllByText("Noch nicht gespielt")).toHaveLength(7);
  });

  it("beugt die Rundenzahl richtig", () => {
    renderMit([lauf(6, "2026-12-01T10:00:00.000Z")]);
    expect(screen.getByText("Runde gespielt")).toBeInTheDocument();
    expect(screen.getByText(/^1 Runde · Rekord 6$/)).toBeInTheDocument();
  });

  it("zeigt Gesamtpunkte und Rundenzahl", () => {
    renderMit([
      lauf(6, "2026-12-01T10:00:00.000Z"),
      lauf(8, "2026-12-02T10:00:00.000Z", "kasus"),
    ]);
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("Punkte gesamt")).toBeInTheDocument();
    expect(screen.getByText("Runden gespielt")).toBeInTheDocument();
  });

  it("markiert den besten Lauf einer Region als Rekord", () => {
    renderMit([
      lauf(5, "2026-12-01T10:00:00.000Z"),
      lauf(7, "2026-12-02T10:00:00.000Z"),
      lauf(6, "2026-12-03T10:00:00.000Z"),
    ]);

    const wortarten = screen.getByRole("heading", { name: "Wortarten-Wald" }).closest("section");
    if (!wortarten) throw new Error("Abschnitt fehlt");

    const eintraege = within(wortarten).getAllByRole("listitem");
    expect(eintraege).toHaveLength(3);
    expect(within(eintraege[0]!).getByText("★ REKORD")).toBeInTheDocument();
    expect(eintraege[0]!).toHaveTextContent("7");
    expect(within(wortarten).getByText(/Rekord 7/)).toBeInTheDocument();
  });
});
