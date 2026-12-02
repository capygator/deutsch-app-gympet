import { describe, expect, it } from "vitest";
import { KLAENGE, playKlang } from "./sound";
import type { Klang } from "./sound";

const ALLE: Klang[] = ["richtig", "falsch", "levelup", "truhe"];

describe("KLAENGE", () => {
  it("hat für jeden Klang eine Tonfolge", () => {
    for (const name of ALLE) {
      expect(KLAENGE[name].length).toBeGreaterThan(0);
    }
  });

  it("hält jeden Ton kurz und hörbar", () => {
    for (const toene of Object.values(KLAENGE)) {
      for (const ton of toene) {
        expect(ton.hz).toBeGreaterThan(50);
        expect(ton.hz).toBeLessThan(5000);
        expect(ton.ms).toBeGreaterThan(0);
        expect(ton.ms).toBeLessThanOrEqual(300);
      }
    }
  });

  it("bleibt in der Summe unter einer halben Sekunde", () => {
    // Länger und der Ton läuft in die nächste Aufgabe hinein.
    for (const toene of Object.values(KLAENGE)) {
      const gesamt = toene.reduce((summe, ton) => summe + ton.ms, 0);
      expect(gesamt).toBeLessThan(500);
    }
  });
});

describe("playKlang", () => {
  it("bleibt ohne Web Audio stumm statt zu werfen", () => {
    // jsdom hat keinen AudioContext. Genau dieser Pfad darf die App nicht
    // mitreissen - ein fehlender Ton ist nie ein Grund für einen Absturz.
    expect("AudioContext" in window).toBe(false);
    for (const name of ALLE) {
      expect(() => playKlang(name)).not.toThrow();
    }
  });
});
