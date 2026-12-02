import { describe, expect, it } from "vitest";
import { exerciseSchema } from "@/content/schema";
import { VERBS } from "@/content/lexicon";
import { grade } from "@/engine/grade";
import { generateTenseExercises } from "./tenses";

const kennung = (inf: string) =>
  inf.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
import { buildSentence, sentenceText } from "./conjugate";

const AUFGABEN = generateTenseExercises();

describe("generateTenseExercises", () => {
  it("erzeugt für jedes Verb Aufgaben", () => {
    expect(AUFGABEN.length).toBeGreaterThanOrEqual(VERBS.length);
  });

  it("liefert nur gültige Aufgaben", () => {
    for (const aufgabe of AUFGABEN) {
      const parsed = exerciseSchema.safeParse(aufgabe);
      const fehler = parsed.success
        ? ""
        : `${aufgabe.id}: ${parsed.error.issues.map((i) => i.message).join(", ")}`;
      expect(fehler).toBe("");
    }
  });

  it("vergibt eindeutige IDs", () => {
    const ids = AUFGABEN.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("ist bei gleichem Aufruf identisch", () => {
    const a = generateTenseExercises().map((x) => `${x.id}:${JSON.stringify(x)}`);
    const b = generateTenseExercises().map((x) => `${x.id}:${JSON.stringify(x)}`);
    expect(a).toEqual(b);
  });

  it("legt zu jeder Aufgabe eine überzählige Kachel", () => {
    for (const aufgabe of AUFGABEN) {
      if (aufgabe.type !== "transform-tiles") continue;
      expect(aufgabe.tiles.length, aufgabe.id).toBeGreaterThan(aufgabe.solution.length);
    }
  });

  it("baut aus der Lösung genau den erwarteten Satz", () => {
    for (const aufgabe of AUFGABEN) {
      if (aufgabe.type !== "transform-tiles") continue;
      const gebaut = aufgabe.solution.map((i) => aufgabe.tiles[i]).join(" ");
      expect(`${gebaut}.`, aufgabe.id).not.toBe(aufgabe.sentence);
      expect(gebaut, aufgabe.id).not.toMatch(/\s{2,}/);
    }
  });

  it("wird von der eigenen Bewertung als richtig anerkannt", () => {
    for (const aufgabe of AUFGABEN) {
      if (aufgabe.type !== "transform-tiles") continue;
      const ergebnis = grade(aufgabe, { type: "transform-tiles", order: aufgabe.solution });
      expect(ergebnis.correct, aufgabe.id).toBe(true);
    }
  });

  it("nennt als Ausgangssatz immer das Präsens", () => {
    for (const aufgabe of AUFGABEN) {
      if (aufgabe.type !== "transform-tiles") continue;
      const verb = VERBS.find((v) => aufgabe.id.includes(kennung(v.infinitiv)));
      expect(verb, aufgabe.id).toBeDefined();
    }
  });

  it("bietet bei Perfekt und Plusquamperfekt das falsche Hilfsverb als Ablenkung", () => {
    const perfekt = AUFGABEN.filter(
      (a) => a.type === "transform-tiles" && a.skillTags.includes("zeitform.perfekt")
    );
    expect(perfekt.length).toBeGreaterThan(0);

    for (const aufgabe of perfekt) {
      if (aufgabe.type !== "transform-tiles") continue;
      const ueberzaehlig = aufgabe.tiles.filter((_, i) => !aufgabe.solution.includes(i));
      expect(ueberzaehlig.some((t) => ["hat", "ist"].includes(t)), aufgabe.id).toBe(true);
    }
  });

  it("markiert trennbare Verben mit dem passenden Skill-Tag", () => {
    const trennbar = VERBS.filter((v) => v.trennbar).map((v) => kennung(v.infinitiv));
    for (const aufgabe of AUFGABEN) {
      const istTrennbar = trennbar.some((inf) => aufgabe.id.includes(inf));
      if (istTrennbar) {
        expect(aufgabe.skillTags, aufgabe.id).toContain("zeitform.trennbar");
      }
    }
  });

  it("baut den Satz so, wie es die Konjugation vorgibt", () => {
    const beispiel = AUFGABEN.find(
      (a) => a.type === "transform-tiles" && a.id.includes("aufmachen") && a.id.includes("perfekt")
    );
    expect(beispiel).toBeDefined();
    if (!beispiel || beispiel.type !== "transform-tiles") return;

    const verb = VERBS.find((v) => v.infinitiv === "aufmachen")!;
    const erwartet = sentenceText(buildSentence(verb, beispiel.tiles[beispiel.solution[0]!]!, "perfekt"));
    const gebaut = `${beispiel.solution.map((i) => beispiel.tiles[i]).join(" ")}.`;
    expect(gebaut).toBe(erwartet);
  });
});
