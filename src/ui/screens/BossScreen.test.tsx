import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { BOSS_LIVES, BOSS_SIZE } from "@/progress/boss";
import { STORAGE_KEY } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import type { Save } from "@/progress/save";
import { BossScreen } from "./BossScreen";

function renderBoss(topicId: string, anpassen: (save: Save) => void = () => {}) {
  const save = createNewSave();
  anpassen(save);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  return render(
    <GameProvider>
      <MemoryRouter initialEntries={[`/boss/${topicId}`]}>
        <Routes>
          <Route path="/boss/:topicId" element={<BossScreen />} />
        </Routes>
      </MemoryRouter>
    </GameProvider>
  );
}

const geschafft = (save: Save) => {
  save.runs = [{ at: "2026-12-02T10:00:00.000Z", topicId: "wortarten", points: 6, total: 8 }];
};

describe("BossScreen", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("bleibt zu, solange die Region nicht sauber gelaufen ist", () => {
    renderBoss("wortarten");
    expect(screen.getByText(/zeigt sich noch nicht/)).toBeInTheDocument();
    expect(screen.getByText(/mindestens 6 von 8/)).toBeInTheDocument();
  });

  it("weist einen unbekannten Boss ab", () => {
    renderBoss("gibt-es-nicht");
    expect(screen.getByText("Diesen Boss gibt es nicht.")).toBeInTheDocument();
  });

  it("startet mit vollen Leben und der vollen Länge", () => {
    renderBoss("wortarten", geschafft);
    expect(screen.getByLabelText(`${BOSS_LIVES} von ${BOSS_LIVES} Leben`)).toBeInTheDocument();
    expect(screen.getByText(`1 / ${BOSS_SIZE}`)).toBeInTheDocument();
  });

  it("zeigt im Kampf keine Tipps", () => {
    renderBoss("wortarten", geschafft);
    expect(screen.queryByText(/^Tipp:/)).toBeNull();
  });

  it("nennt die Region im Titel", () => {
    renderBoss("wortarten", geschafft);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Wortarten-Wald");
  });
});
