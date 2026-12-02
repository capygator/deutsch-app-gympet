import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { exercisesForTopic, topicsWithContent } from "@/engine/exerciseBank";
import { TOPIC_IDS } from "@/content/topics";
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
    // Die leere Region wird gesucht, nicht benannt - sonst bricht der Test,
    // sobald sie Inhalt bekommt.
    const bespielt = new Set(topicsWithContent());
    const leer = TOPIC_IDS.find((id) => !bespielt.has(id));
    if (!leer) throw new Error("alle Regionen haben Inhalt - Test anpassen");

    const save = createNewSave();
    save.regions[leer].unlocked = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));

    renderQuest(leer);
    expect(screen.getByText(/hat noch keine Aufgaben/)).toBeInTheDocument();
  });

  it("beginnt beim Regionswechsel eine neue Runde", async () => {
    const save = createNewSave();
    save.regions.kasus.unlocked = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));

    render(
      <GameProvider>
        <MemoryRouter initialEntries={["/quest/wortarten"]}>
          <Link to="/quest/kasus">Zu Kasus</Link>
          <Routes>
            <Route path="/quest/:topicId" element={<QuestScreen />} />
          </Routes>
        </MemoryRouter>
      </GameProvider>
    );

    expect(screen.getByRole("heading", { name: "Wortarten-Wald" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Zu Kasus" }));

    expect(screen.getByRole("heading", { name: "Kasus-Katakomben" })).toBeInTheDocument();
    expect(screen.getByText("1 / 8")).toBeInTheDocument();

    // Entscheidend: Es muss eine Kasus-Aufgabe sein. Die Überschrift allein
    // beweist nichts, die kommt aus einem Prop und wechselt auch ohne Remount.
    const gestellt = screen.getAllByRole("heading", { level: 2 })[0]?.textContent;
    const kasusFragen = exercisesForTopic("kasus").map((exercise) => exercise.prompt);
    expect(kasusFragen).toContain(gestellt);
  });

  it("spielt die Kasus-Katakomben, sobald sie offen sind", () => {
    const save = createNewSave();
    save.regions.kasus.unlocked = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));

    renderQuest("kasus");
    expect(screen.getByRole("heading", { name: "Kasus-Katakomben" })).toBeInTheDocument();
    expect(screen.getByText("1 / 8")).toBeInTheDocument();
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
