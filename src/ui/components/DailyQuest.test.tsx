import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { DAILY_QUEST_GOAL } from "@/progress/dailyQuest";
import { STORAGE_KEY, loadSave } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import type { Save } from "@/progress/save";
import { DailyQuest } from "./DailyQuest";

function renderMit(antwortenHeute: number, anpassen: (save: Save) => void = () => {}) {
  const save = createNewSave();
  save.history = Array.from({ length: antwortenHeute }, () => ({
    at: new Date().toISOString(),
    topicId: "wortarten" as const,
    skillTags: ["wortart.nomen"],
    correct: true,
    ms: 2000,
  }));
  anpassen(save);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  return render(
    <GameProvider>
      <MemoryRouter>
        <DailyQuest />
      </MemoryRouter>
    </GameProvider>
  );
}

describe("DailyQuest", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("zeigt den Fortschritt des Tages", () => {
    renderMit(1);
    expect(screen.getByText(`1 / ${DAILY_QUEST_GOAL}`)).toBeInTheDocument();
  });

  it("beugt die Restanzahl richtig", () => {
    renderMit(DAILY_QUEST_GOAL - 1);
    expect(screen.getByText(/Noch 1 Aufgabe bis/)).toBeInTheDocument();
  });

  it("bietet das Abholen erst beim Tagesziel an", () => {
    renderMit(DAILY_QUEST_GOAL - 1);
    expect(screen.queryByRole("button", { name: /ABHOLEN/ })).toBeNull();
  });

  it("holt die Belohnung ab und speichert sie", async () => {
    renderMit(DAILY_QUEST_GOAL);

    await userEvent.click(screen.getByRole("button", { name: /ABHOLEN/ }));

    expect(screen.getByRole("dialog", { name: "Tagesquest abgeholt" })).toBeInTheDocument();
    expect(loadSave(localStorage).save.hero.xp).toBeGreaterThan(0);
  });

  it("lässt sich am selben Tag nur einmal abholen", async () => {
    renderMit(DAILY_QUEST_GOAL);

    await userEvent.click(screen.getByRole("button", { name: /ABHOLEN/ }));
    await userEvent.click(screen.getByRole("button", { name: "WEITER" }));

    expect(screen.getByText("ERLEDIGT")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ABHOLEN/ })).toBeNull();
  });
});
