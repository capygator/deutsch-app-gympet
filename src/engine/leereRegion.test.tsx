/**
 * Schutzpfade für eine Region ohne Aufgaben.
 *
 * Seit alle sieben Regionen Inhalt haben, lässt sich dieser Fall nicht mehr
 * über echte Daten herstellen. Die Absicherung bleibt trotzdem nötig: Sie
 * greift, sobald jemand eine Region anlegt und die Aufgaben nachreicht. Also
 * wird die Bank hier leer gestellt.
 */

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/engine/exerciseBank", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/engine/exerciseBank")>();
  return { ...original, exercisesForTopic: () => [] };
});

const { bossAvailable } = await import("@/progress/boss");
const { GameProvider } = await import("@/progress/GameProvider");
const { STORAGE_KEY } = await import("@/progress/persist");
const { createNewSave } = await import("@/progress/save");
const { QuestScreen } = await import("@/ui/screens/QuestScreen");

describe("Region ohne Aufgaben", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("zeigt keinen Boss an, auch wenn die Schwelle erreicht wäre", () => {
    const save = createNewSave();
    save.runs = [{ at: "2026-12-02T10:00:00.000Z", topicId: "wortarten", points: 8, total: 8 }];

    expect(bossAvailable(save, "wortarten")).toBe(false);
  });

  it("weist die Runde mit einem Hinweis ab, statt leer dazustehen", () => {
    const save = createNewSave();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));

    render(
      <GameProvider>
        <MemoryRouter initialEntries={["/quest/wortarten"]}>
          <Routes>
            <Route path="/quest/:topicId" element={<QuestScreen />} />
          </Routes>
        </MemoryRouter>
      </GameProvider>
    );

    expect(screen.getByText(/hat noch keine Aufgaben/)).toBeInTheDocument();
  });
});
