import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useDialogTastatur } from "./useDialogTastatur";

function Dialog({ offen, onClose }: { offen: boolean; onClose: () => void }) {
  const knopf = useDialogTastatur(offen, onClose);
  return (
    <div>
      <button type="button">draußen</button>
      {offen && (
        <div role="dialog" aria-modal="true" aria-label="Levelaufstieg">
          <button ref={knopf} type="button" onClick={onClose}>
            WEITER
          </button>
        </div>
      )}
    </div>
  );
}

describe("useDialogTastatur", () => {
  it("setzt den Fokus beim Öffnen auf den Weiter-Knopf", () => {
    render(<Dialog offen onClose={() => {}} />);

    // Ohne das wäre das Overlay eine Sackgasse: Die Aufgabenscreens geben ihr
    // Enter bei offenem Dialog ab, und der Dialog nähme es nicht an.
    expect(screen.getByRole("button", { name: "WEITER" })).toHaveFocus();
  });

  it("schließt mit Enter, weil der Knopf den Fokus hat", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Dialog offen onClose={onClose} />);

    await user.keyboard("{Enter}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("schließt mit Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Dialog offen onClose={onClose} />);

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hört nicht mit, solange nichts offen ist", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Dialog offen={false} onClose={onClose} />);

    await user.keyboard("{Escape}");

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "draußen" })).not.toHaveFocus();
  });
})
