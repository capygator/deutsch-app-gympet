import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY, loadSave } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import { HeroRail } from "./HeroRail";

function renderRail() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createNewSave()));
  return render(
    <GameProvider>
      <MemoryRouter>
        <HeroRail />
      </MemoryRouter>
    </GameProvider>
  );
}

describe("Ton-Schalter", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("ist zu Beginn an", () => {
    renderRail();
    expect(screen.getByRole("button", { name: /TON AN/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("schaltet ab und schreibt das in den Spielstand", async () => {
    const user = userEvent.setup();
    renderRail();

    await user.click(screen.getByRole("button", { name: /TON AN/ }));

    const knopf = screen.getByRole("button", { name: /TON AUS/ });
    expect(knopf).toHaveAttribute("aria-pressed", "false");
    // Dauerhaft, nicht nur für diese Sitzung.
    expect(loadSave().save.settings.sound).toBe(false);
  });

  it("schaltet wieder an", async () => {
    const user = userEvent.setup();
    renderRail();

    await user.click(screen.getByRole("button", { name: /TON AN/ }));
    await user.click(screen.getByRole("button", { name: /TON AUS/ }));

    expect(screen.getByRole("button", { name: /TON AN/ })).toBeInTheDocument();
    expect(loadSave().save.settings.sound).toBe(true);
  });
});
