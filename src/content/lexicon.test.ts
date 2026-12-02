import { describe, expect, it } from "vitest";
import { VERBS } from "./lexicon";
import { verbLexiconSchema } from "./lexiconSchema";

describe("Verb-Lexikon", () => {
  it("entspricht dem Schema", () => {
    const parsed = verbLexiconSchema.safeParse(VERBS);
    const fehler = parsed.success
      ? ""
      : parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    expect(fehler).toBe("");
  });

  it("führt jeden Infinitiv nur einmal", () => {
    const alle = VERBS.map((v) => v.infinitiv);
    expect(new Set(alle).size).toBe(alle.length);
  });

  it("gibt trennbaren Verben ein Präfix und anderen keines", () => {
    for (const verb of VERBS) {
      if (verb.trennbar) {
        expect(verb.praefix, verb.infinitiv).toBeDefined();
        expect(verb.infinitiv.startsWith(verb.praefix!), verb.infinitiv).toBe(true);
      } else {
        expect(verb.praefix, verb.infinitiv).toBeUndefined();
      }
    }
  });

  it("baut das Partizip II trennbarer Verben mit dem Präfix", () => {
    for (const verb of VERBS.filter((v) => v.trennbar)) {
      expect(verb.partizip2.startsWith(verb.praefix!), verb.infinitiv).toBe(true);
    }
  });

  it("lässt das Präfix aus den Präsens- und Präteritumformen heraus", () => {
    for (const verb of VERBS.filter((v) => v.trennbar)) {
      expect(verb.praesens3sg.startsWith(verb.praefix!), verb.infinitiv).toBe(false);
      expect(verb.praeteritum3sg.startsWith(verb.praefix!), verb.infinitiv).toBe(false);
    }
  });

  it("deckt alle drei Verbklassen ab", () => {
    const klassen = new Set(VERBS.map((v) => v.klasse));
    expect([...klassen].sort()).toEqual(["gemischt", "schwach", "stark"]);
  });

  it("enthält Verben mit sein-Perfekt", () => {
    expect(VERBS.filter((v) => v.hilfsverb === "sein").length).toBeGreaterThanOrEqual(8);
  });

  it("enthält trennbare Verben", () => {
    expect(VERBS.filter((v) => v.trennbar).length).toBeGreaterThanOrEqual(5);
  });

  it("enthält Verben mit Umlautwechsel im Präsens", () => {
    const umlaut = VERBS.filter(
      (v) => /[äöü]/.test(v.praesens3sg) && !/[äöü]/.test(v.infinitiv)
    );
    expect(umlaut.length).toBeGreaterThanOrEqual(4);
  });

  it("bildet schwache Verben regelmäßig auf -te und ge...t", () => {
    for (const verb of VERBS.filter((v) => v.klasse === "schwach")) {
      expect(verb.praeteritum3sg.endsWith("te"), verb.infinitiv).toBe(true);
      expect(verb.partizip2.endsWith("t"), verb.infinitiv).toBe(true);
    }
  });

  it("bildet starke Verben auf -en im Partizip II", () => {
    for (const verb of VERBS.filter((v) => v.klasse === "stark")) {
      expect(verb.partizip2.endsWith("en"), verb.infinitiv).toBe(true);
    }
  });
});
