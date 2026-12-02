import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GameProvider } from "@/progress/GameProvider";
import { STORAGE_KEY } from "@/progress/persist";
import { createNewSave } from "@/progress/save";
import { useKlang } from "./useKlang";

const playKlang = vi.hoisted(() => vi.fn());
vi.mock("@/game/sound", () => ({ playKlang }));

function Probe() {
  const klang = useKlang();
  return (
    <button type="button" onClick={() => klang("richtig")}>
      TÖNEN
    </button>
  );
}

function renderProbe(ton: boolean) {
  const save = createNewSave();
  save.settings.sound = ton;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  return render(
    <GameProvider>
      <Probe />
    </GameProvider>
  );
}

describe("useKlang", () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    playKlang.mockClear();
  });

  it("tönt, wenn der Ton an ist", async () => {
    const user = userEvent.setup();
    renderProbe(true);

    await user.click(screen.getByRole("button"));

    expect(playKlang).toHaveBeenCalledWith("richtig");
  });

  it("bleibt still, wenn der Ton abgeschaltet ist", async () => {
    const user = userEvent.setup();
    renderProbe(false);

    await user.click(screen.getByRole("button"));

    // Der Hook ist die einzige Stelle, die das entscheidet. Sonst gäbe es
    // einen zweiten Schalter, der mit save.settings.sound auseinanderläuft.
    expect(playKlang).not.toHaveBeenCalled();
  });
});
