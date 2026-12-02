import { describe, expect, it } from "vitest";
import { mulberry32, shuffle } from "./random";

describe("mulberry32", () => {
  it("liefert bei gleichem Seed dieselbe Folge", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("liefert bei anderem Seed eine andere Folge", () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it("bleibt im Intervall [0, 1)", () => {
    const random = mulberry32(7);
    for (let i = 0; i < 200; i += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("shuffle", () => {
  it("behält alle Elemente", () => {
    const input = [1, 2, 3, 4, 5];
    expect(shuffle(input, mulberry32(3)).sort((a, b) => a - b)).toEqual(input);
  });

  it("lässt die Eingabe unverändert", () => {
    const input = [1, 2, 3, 4, 5];
    shuffle(input, mulberry32(3));
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it("ist bei gleichem Seed reproduzierbar", () => {
    const input = ["a", "b", "c", "d", "e", "f"];
    expect(shuffle(input, mulberry32(9))).toEqual(shuffle(input, mulberry32(9)));
  });
});
