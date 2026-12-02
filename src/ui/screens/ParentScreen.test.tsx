import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY, loadSave } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import type { HistoryEntry, Save } from "@/progress/save";
import { ParentScreen } from "./ParentScreen";

function renderMit(anpassen: (save: Save) => void = () => {}) {
  const save = createNewSave({ heroName: "Finn" });
  anpassen(save);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  return render(
    <GameProvider>
      <MemoryRouter>
        <ParentScreen />
      </MemoryRouter>
    </GameProvider>
  );
}

function antwort(correct: boolean, ms = 5000, tags = ["wortart.nomen"]): HistoryEntry {
  return { at: new Date().toISOString(), topicId: "wortarten", skillTags: tags, correct, ms };
}

async function oeffnen(pin = "1234") {
  const feld = screen.getByLabelText(/PIN/);
  await userEvent.type(feld, pin);
  await userEvent.click(screen.getByRole("button", { name: /PIN FESTLEGEN|ÖFFNEN/ }));
}

function abschnitt(titel: string): HTMLElement {
  const bereich = screen.getByRole("heading", { name: titel }).closest("section");
  if (!bereich) throw new Error(`Abschnitt ${titel} fehlt`);
  return bereich;
}

describe("Zugang zur Elternansicht", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("verlangt beim ersten Mal, eine PIN festzulegen", () => {
    renderMit();
    expect(screen.getByRole("button", { name: "PIN FESTLEGEN" })).toBeInTheDocument();
    expect(screen.getByText(/Lege eine vierstellige PIN fest/)).toBeInTheDocument();
  });

  it("nimmt nur vier Ziffern an", async () => {
    renderMit();
    await userEvent.type(screen.getByLabelText("Neue PIN"), "12");
    expect(screen.getByRole("button", { name: "PIN FESTLEGEN" })).toBeDisabled();
  });

  it("filtert Buchstaben aus der Eingabe", async () => {
    renderMit();
    await userEvent.type(screen.getByLabelText("Neue PIN"), "12ab34");
    expect(screen.getByLabelText("Neue PIN")).toHaveValue("1234");
  });

  it("merkt sich die PIN im Spielstand", async () => {
    renderMit();
    await oeffnen("4711");
    expect(loadSave(localStorage).save.parentPin).toBe("4711");
  });

  it("verlangt später die gesetzte PIN", () => {
    renderMit((save) => {
      save.parentPin = "1234";
    });
    expect(screen.getByRole("button", { name: "ÖFFNEN" })).toBeInTheDocument();
    expect(screen.getByText("Gib die vierstellige PIN ein.")).toBeInTheDocument();
  });

  it("weist eine falsche PIN ab", async () => {
    renderMit((save) => {
      save.parentPin = "1234";
    });

    await oeffnen("9999");

    expect(screen.getByText("Falsche PIN.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "THEMEN" })).toBeNull();
  });

  it("öffnet bei richtiger PIN den Bericht", async () => {
    renderMit((save) => {
      save.parentPin = "1234";
    });

    await oeffnen("1234");

    expect(screen.getByRole("heading", { name: "THEMEN" })).toBeInTheDocument();
  });
});

describe("Bericht", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("nennt den Heldennamen", async () => {
    renderMit();
    await oeffnen();
    expect(screen.getByText("Lernstand von Finn")).toBeInTheDocument();
  });

  it("listet alle sieben Themen", async () => {
    renderMit();
    await oeffnen();
    expect(within(abschnitt("THEMEN")).getAllByRole("listitem")).toHaveLength(7);
  });

  it("weist ungeübte Themen aus", async () => {
    renderMit();
    await oeffnen();
    expect(within(abschnitt("THEMEN")).getAllByText("noch nicht geübt")).toHaveLength(7);
  });

  it("zeigt Aufgabenzahl und Trefferquote eines geübten Themas", async () => {
    renderMit((save) => {
      save.history = [antwort(true), antwort(true), antwort(false), antwort(true)];
    });
    await oeffnen();

    expect(within(abschnitt("THEMEN")).getByText(/4 Aufgaben · 75% richtig/)).toBeInTheDocument();
  });

  it("hält sich bei den Fehlerschwerpunkten zurück, solange zu wenig Daten da sind", async () => {
    renderMit((save) => {
      save.mastery = { "wortart.nomen": { box: 1, dueAt: "2026-12-03", seen: 2, correct: 0 } };
    });
    await oeffnen();

    expect(within(abschnitt("FEHLERSCHWERPUNKTE")).getByText(/Noch zu wenig Daten/)).toBeInTheDocument();
  });

  it("nennt Fehlerschwerpunkte in Klartext", async () => {
    renderMit((save) => {
      save.mastery = {
        "wortart.praeposition": { box: 1, dueAt: "2026-12-03", seen: 10, correct: 3 },
      };
    });
    await oeffnen();

    const bereich = abschnitt("FEHLERSCHWERPUNKTE");
    expect(within(bereich).getByText("Präposition")).toBeInTheDocument();
    expect(within(bereich).getByText(/70% Fehler · 10 Versuche/)).toBeInTheDocument();
  });

  it("zeigt vierzehn Tage im Diagramm", async () => {
    renderMit();
    await oeffnen();
    expect(within(screen.getByLabelText("Aufgaben je Tag")).getAllByRole("listitem")).toHaveLength(14);
  });
});

describe("Spielstand zurücksetzen", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  async function mitFortschritt() {
    renderMit((save) => {
      save.hero.xp = 5000;
      save.inventory = ["ruestung-leinen", "helm-drachenhelm"];
      save.runs = [{ at: "2026-12-02T10:00:00.000Z", topicId: "wortarten", points: 8, total: 8 }];
      save.regions.kasus.unlocked = true;
    });
    await oeffnen();
  }

  it("löscht nichts beim ersten Klick, sondern fragt nach", async () => {
    await mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));

    expect(screen.getByText("WIRKLICH VON VORN?")).toBeInTheDocument();
    expect(loadSave(localStorage).save.hero.xp).toBe(5000);
  });

  it("lässt sich abbrechen", async () => {
    await mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));
    await userEvent.click(screen.getByRole("button", { name: "ABBRECHEN" }));

    expect(loadSave(localStorage).save.hero.xp).toBe(5000);
  });

  it("setzt nach der Bestätigung alles zurück", async () => {
    await mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));
    await userEvent.click(screen.getByRole("button", { name: "JA, ALLES LÖSCHEN" }));

    const danach = loadSave(localStorage).save;
    expect(danach.hero.xp).toBe(0);
    expect(danach.runs).toEqual([]);
    expect(danach.inventory).toEqual(["ruestung-leinen"]);
    expect(danach.regions.kasus.unlocked).toBe(false);
    expect(screen.getByText("Spiel zurückgesetzt.")).toBeInTheDocument();
  });
});
