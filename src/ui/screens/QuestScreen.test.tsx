import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY } from "@/progress/persist";
import { loadSave } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import { QuestScreen } from "./QuestScreen";

function renderQuest(topicId: string) {
  return render(
    <GameProvider>
      <MemoryRouter initialEntries={[`/quest/${topicId}`]}>
        <Routes>
          <Route path="/quest/:topicId" element={<QuestScreen />} />
        </Routes>
      </MemoryRouter>
    </GameProvider>
  );
}

describe("QuestScreen", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("zeigt die Region und den Rundenfortschritt", () => {
    renderQuest("wortarten");
    expect(screen.getByRole("heading", { name: "Wortarten-Wald" })).toBeInTheDocument();
    expect(screen.getByText("1 / 8")).toBeInTheDocument();
  });

  it("sperrt Prüfen, solange nichts ausgewählt ist", () => {
    renderQuest("wortarten");
    expect(screen.getByRole("button", { name: "PRÜFEN" })).toBeDisabled();
  });

  it("weist eine verschlossene Region ab", () => {
    renderQuest("passiv");
    expect(screen.getByText(/ist noch verschlossen/)).toBeInTheDocument();
  });

  it("weist eine offene Region ohne Aufgaben ab", () => {
    const save = createNewSave();
    save.regions.kasus.unlocked = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));

    renderQuest("kasus");
    expect(screen.getByText(/hat noch keine Aufgaben/)).toBeInTheDocument();
  });

  it("weist eine unbekannte Region ab", () => {
    renderQuest("gibt-es-nicht");
    expect(screen.getByText("Diese Region gibt es nicht.")).toBeInTheDocument();
  });

  it("bewertet eine Antwort, schreibt XP und speichert sie dauerhaft", async () => {
    renderQuest("wortarten");

    // Erste Aufgabe beantworten: irgendein Wort markieren bzw. eine Option wählen.
    const firstToken = screen
      .getAllByRole("button")
      .find((button) => button.getAttribute("aria-pressed") === "false");
    if (!firstToken) throw new Error("Keine beantwortbare Aufgabe gefunden");

    await userEvent.click(firstToken);
    await userEvent.click(screen.getByRole("button", { name: "PRÜFEN" }));

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText(/RICHTIG|DANEBEN/)).toBeInTheDocument();

    // Die Antwort ist im Spielstand gelandet.
    const stored = loadSave(localStorage);
    expect(stored.save.history).toHaveLength(1);
    expect(stored.save.streak.current).toBe(1);
  });
});
