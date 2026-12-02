import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { PALETTES } from "@/game/items";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY, loadSave } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import type { Save } from "@/progress/save";
import { HeroScreen } from "./HeroScreen";

function renderMit(anpassen: (save: Save) => void = () => {}) {
  const save = createNewSave({ heroName: "Finn" });
  anpassen(save);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  return render(
    <GameProvider>
      <MemoryRouter>
        <HeroScreen />
      </MemoryRouter>
    </GameProvider>
  );
}

function regal(ueberschrift: string): HTMLElement {
  const abschnitt = screen.getByRole("heading", { name: ueberschrift }).closest("section");
  if (!abschnitt) throw new Error(`Abschnitt ${ueberschrift} fehlt`);
  return abschnitt;
}

describe("HeroScreen", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("zeigt den Heldennamen", () => {
    renderMit();
    expect(screen.getByRole("heading", { name: "Finn", level: 1 })).toBeInTheDocument();
  });

  it("zeigt nur Items aus dem Inventar", () => {
    renderMit((save) => {
      save.inventory = ["ruestung-leinen", "ruestung-leder"];
    });

    const ruestung = regal("RÜSTUNG");
    expect(within(ruestung).getByRole("button", { name: /Leinenkluft/ })).toBeInTheDocument();
    expect(within(ruestung).getByRole("button", { name: /Lederrüstung/ })).toBeInTheDocument();
    expect(within(ruestung).queryByRole("button", { name: /Kettenhemd/ })).toBeNull();
  });

  it("weist auf leere Slots hin, statt sie wegzulassen", () => {
    renderMit();
    expect(within(regal("HELM")).getByText(/Noch nichts gefunden/)).toBeInTheDocument();
  });

  it("legt ein Item an und speichert das dauerhaft", async () => {
    renderMit((save) => {
      save.inventory = ["ruestung-leinen", "ruestung-leder"];
    });

    await userEvent.click(
      within(regal("RÜSTUNG")).getByRole("button", { name: /Lederrüstung/ })
    );

    expect(
      within(regal("RÜSTUNG")).getByRole("button", { name: /Lederrüstung/ })
    ).toHaveAttribute("aria-pressed", "true");
    expect(loadSave(localStorage).save.hero.equipped.ruestung).toBe("ruestung-leder");
  });

  it("legt ein angelegtes Item beim zweiten Klick wieder ab", async () => {
    renderMit((save) => {
      save.inventory = ["ruestung-leinen"];
    });

    await userEvent.click(
      within(regal("RÜSTUNG")).getByRole("button", { name: /Leinenkluft/ })
    );

    expect(loadSave(localStorage).save.hero.equipped.ruestung).toBeNull();
  });

  it("wechselt die Farbe und speichert sie", async () => {
    renderMit();

    await userEvent.click(within(regal("FARBE")).getByRole("button", { name: /Glutrot/ }));

    expect(loadSave(localStorage).save.hero.palette).toBe("glut");
  });

  it("zeigt jede Farbe des Katalogs zur Auswahl", () => {
    renderMit();
    expect(within(regal("FARBE")).getAllByRole("button")).toHaveLength(PALETTES.length);
  });
});

describe("Heldennamen ändern", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("zeigt den aktuellen Namen", () => {
    renderMit();
    expect(screen.getByLabelText("Name deines Helden")).toHaveValue("Finn");
  });

  it("speichert einen neuen Namen dauerhaft", async () => {
    renderMit();

    const feld = screen.getByLabelText("Name deines Helden");
    await userEvent.clear(feld);
    await userEvent.type(feld, "Drachentöter");
    await userEvent.click(screen.getByRole("button", { name: "SPEICHERN" }));

    expect(loadSave(localStorage).save.hero.name).toBe("Drachentöter");
  });

  it("lässt einen leeren Namen nicht speichern", async () => {
    renderMit();

    await userEvent.clear(screen.getByLabelText("Name deines Helden"));

    expect(screen.getByRole("button", { name: "SPEICHERN" })).toBeDisabled();
  });

  it("lässt den unveränderten Namen nicht speichern", () => {
    renderMit();
    expect(screen.getByRole("button", { name: "SPEICHERN" })).toBeDisabled();
  });
});

describe("Spiel zurücksetzen", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  function mitFortschritt() {
    return renderMit((save) => {
      save.hero.xp = 5000;
      save.inventory = ["ruestung-leinen", "helm-drachenhelm"];
      save.hero.equipped.helm = "helm-drachenhelm";
      save.runs = [{ at: "2026-12-02T10:00:00.000Z", topicId: "wortarten", points: 8, total: 8 }];
      save.regions.kasus.unlocked = true;
    });
  }

  it("löscht nichts beim ersten Klick, sondern fragt nach", async () => {
    mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));

    expect(screen.getByText("WIRKLICH VON VORN?")).toBeInTheDocument();
    expect(loadSave(localStorage).save.hero.xp).toBe(5000);
  });

  it("lässt sich abbrechen", async () => {
    mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));
    await userEvent.click(screen.getByRole("button", { name: "ABBRECHEN" }));

    expect(screen.queryByText("WIRKLICH VON VORN?")).toBeNull();
    expect(loadSave(localStorage).save.hero.xp).toBe(5000);
  });

  it("setzt nach der Bestätigung alles zurück", async () => {
    mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));
    await userEvent.click(screen.getByRole("button", { name: "JA, ALLES LÖSCHEN" }));

    const danach = loadSave(localStorage).save;
    expect(danach.hero.xp).toBe(0);
    expect(danach.runs).toEqual([]);
    expect(danach.inventory).toEqual(["ruestung-leinen"]);
    expect(danach.hero.equipped.helm).toBeNull();
    expect(danach.regions.kasus.unlocked).toBe(false);
    expect(danach.mastery).toEqual({});
  });

  it("stellt nach dem Zurücksetzen auch den Standardnamen im Feld dar", async () => {
    mitFortschritt();

    await userEvent.click(screen.getByRole("button", { name: /SPIEL ZURÜCKSETZEN/ }));
    await userEvent.click(screen.getByRole("button", { name: "JA, ALLES LÖSCHEN" }));

    expect(screen.getByLabelText("Name deines Helden")).toHaveValue("Held");
  });
});
