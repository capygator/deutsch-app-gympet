import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useRef } from "react";
import { useEnterBestaetigung } from "./useEnterBestaetigung";

type Aufbau = {
  aktiv?: boolean;
  pruefbar?: boolean;
  geprueft?: boolean;
};

function Harness({
  pruefen,
  weiter,
  aktiv = true,
  pruefbar = true,
  geprueft = false,
}: Aufbau & { pruefen: () => void; weiter: () => void }) {
  const panel = useRef<HTMLElement | null>(null);

  useEnterBestaetigung({
    panel,
    aktiv,
    pruefen: pruefbar && !geprueft ? pruefen : null,
    weiter: geprueft ? weiter : null,
  });

  return (
    <div>
      {/* Außerhalb des Panels: Kopfzeile und Schiene. */}
      <a href="#/">ZUR KARTE</a>
      <button type="button">TON AN</button>

      <section ref={panel}>
        <button type="button">Antwortkachel</button>
        <a href="#/hilfe">Mehr dazu</a>
        <button type="button" data-enter-eigen>
          PRÜFEN
        </button>
      </section>
    </div>
  );
}

function renderHarness(aufbau: Aufbau = {}) {
  const pruefen = vi.fn();
  const weiter = vi.fn();
  render(<Harness {...aufbau} pruefen={pruefen} weiter={weiter} />);
  return { pruefen, weiter };
}

describe("useEnterBestaetigung", () => {
  it("prüft, wenn Enter im Panel kommt", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    screen.getByRole("button", { name: "Antwortkachel" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).toHaveBeenCalledTimes(1);
  });

  it("geht weiter, sobald geprüft ist", async () => {
    const user = userEvent.setup();
    const { pruefen, weiter } = renderHarness({ geprueft: true });

    screen.getByRole("button", { name: "Antwortkachel" }).focus();
    await user.keyboard("{Enter}");

    expect(weiter).toHaveBeenCalledTimes(1);
    expect(pruefen).not.toHaveBeenCalled();
  });

  it("lässt Links in Ruhe", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    // Ein Link hat anders als ein Knopf nicht einmal die Leertaste als
    // Ausweg: Wird ihm Enter genommen, ist er mit der Tastatur tot.
    screen.getByRole("link", { name: "ZUR KARTE" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).not.toHaveBeenCalled();
  });

  it("lässt auch einen Link im Panel in Ruhe", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    screen.getByRole("link", { name: "Mehr dazu" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).not.toHaveBeenCalled();
  });

  it("lässt Knöpfe außerhalb des Panels ihr Enter behalten", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    screen.getByRole("button", { name: "TON AN" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).not.toHaveBeenCalled();
  });

  it("überlässt den Prüfen-Knopf dem Browser", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    // Sonst liefe check() zweimal: einmal aus dem Hook, einmal aus dem Klick,
    // den der Browser bei Enter auf einem Knopf ohnehin auslöst.
    screen.getByRole("button", { name: "PRÜFEN" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).not.toHaveBeenCalled();
  });

  it("schweigt, solange keine Aufgabe läuft", async () => {
    const user = userEvent.setup();
    const { pruefen, weiter } = renderHarness({ aktiv: false, geprueft: true });

    // Am Rundenende gehören NOCHMAL, BESTENLISTE und ZUR KARTE der Tastatur.
    screen.getByRole("button", { name: "Antwortkachel" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).not.toHaveBeenCalled();
    expect(weiter).not.toHaveBeenCalled();
  });

  it("tut nichts, solange nichts Prüfbares dasteht", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness({ pruefbar: false });

    screen.getByRole("button", { name: "Antwortkachel" }).focus();
    await user.keyboard("{Enter}");

    expect(pruefen).not.toHaveBeenCalled();
  });

  it("überlässt einem offenen Overlay sein Enter", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.append(dialog);

    screen.getByRole("button", { name: "Antwortkachel" }).focus();
    await user.keyboard("{Enter}");
    dialog.remove();

    expect(pruefen).not.toHaveBeenCalled();
  });

  it("zählt gehaltenes Enter nur einmal", async () => {
    const user = userEvent.setup();
    const { pruefen } = renderHarness();

    const kachel = screen.getByRole("button", { name: "Antwortkachel" });
    kachel.focus();
    await user.keyboard("{Enter}");
    // Die Wiederholungen eines gehaltenen Enter würden sonst über die
    // Erklärung hinwegrauschen.
    kachel.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true })
    );

    expect(pruefen).toHaveBeenCalledTimes(1);
  });
});
