import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY, loadSave } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import { SoundToggle } from "./SoundToggle";

function renderToggle() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createNewSave()));
  return render(
    <GameProvider>
      <SoundToggle />
    </GameProvider>
  );
}

describe("SoundToggle", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("nennt den Zustand im Namen des Knopfes", () => {
    renderToggle();

    const knopf = screen.getByRole("button", { name: /TON AN/ });
    // Kein aria-pressed daneben: zusammen mit dem Namen ergäbe das die
    // widersprüchliche Ansage "Ton aus, nicht gedrückt".
    expect(knopf).not.toHaveAttribute("aria-pressed");
  });

  it("schaltet ab und schreibt das in den Spielstand", async () => {
    const user = userEvent.setup();
    renderToggle();

    await user.click(screen.getByRole("button", { name: /TON AN/ }));

    expect(screen.getByRole("button", { name: /TON AUS/ })).toBeInTheDocument();
    // Dauerhaft, nicht nur für diese Sitzung.
    expect(loadSave().save.settings.sound).toBe(false);
  });

  it("schaltet wieder an", async () => {
    const user = userEvent.setup();
    renderToggle();

    await user.click(screen.getByRole("button", { name: /TON AN/ }));
    await user.click(screen.getByRole("button", { name: /TON AUS/ }));

    expect(screen.getByRole("button", { name: /TON AN/ })).toBeInTheDocument();
    expect(loadSave().save.settings.sound).toBe(true);
  });
});
