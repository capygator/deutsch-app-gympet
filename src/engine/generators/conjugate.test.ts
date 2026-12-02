import { describe, expect, it } from "vitest";
import { verbByInfinitiv } from "@/content/lexicon";
import { VERBS } from "@/content/lexicon";
import { TENSES, buildSentence, sentenceText } from "./conjugate";
import type { Tense } from "./conjugate";

function satz(infinitiv: string, tense: Tense, subjekt = "er"): string {
  const verb = verbByInfinitiv(infinitiv);
  if (!verb) throw new Error(`Verb ${infinitiv} fehlt im Lexikon`);
  return sentenceText(buildSentence(verb, subjekt, tense));
}

describe("Trennbare Verben", () => {
  it("stellt das Präfix im Präsens ans Satzende", () => {
    expect(satz("aufmachen", "praesens")).toBe("Er macht die Tür auf.");
  });

  it("stellt das Präfix im Präteritum ans Satzende", () => {
    expect(satz("aufmachen", "praeteritum")).toBe("Er machte die Tür auf.");
  });

  it("baut das Präfix im Perfekt in das Partizip ein", () => {
    expect(satz("aufmachen", "perfekt")).toBe("Er hat die Tür aufgemacht.");
  });

  it("baut das Präfix im Plusquamperfekt ebenso ein", () => {
    expect(satz("aufmachen", "plusquamperfekt")).toBe("Er hatte die Tür aufgemacht.");
  });

  it("stellt im Futur I den ganzen Infinitiv ans Ende", () => {
    expect(satz("aufmachen", "futur1")).toBe("Er wird die Tür aufmachen.");
  });

  it("kommt mit leerer Satzergänzung klar", () => {
    expect(satz("mitkommen", "praesens")).toBe("Er kommt mit.");
    expect(satz("mitkommen", "perfekt")).toBe("Er ist mitgekommen.");
  });
});

describe("Hilfsverb im Perfekt", () => {
  it("nimmt sein für Verben der Ortsveränderung", () => {
    expect(satz("fahren", "perfekt")).toBe("Er ist nach Berlin gefahren.");
    expect(satz("gehen", "perfekt")).toBe("Er ist nach Hause gegangen.");
  });

  it("nimmt haben für die übrigen", () => {
    expect(satz("lesen", "perfekt")).toBe("Er hat ein Buch gelesen.");
  });

  it("setzt das Hilfsverb im Plusquamperfekt ins Präteritum", () => {
    expect(satz("fahren", "plusquamperfekt")).toBe("Er war nach Berlin gefahren.");
    expect(satz("lesen", "plusquamperfekt")).toBe("Er hatte ein Buch gelesen.");
  });
});

describe("Unregelmäßige Formen", () => {
  it("bildet gemischte Verben mit Umlaut und -te", () => {
    expect(satz("bringen", "praeteritum")).toBe("Er brachte das Paket.");
    expect(satz("bringen", "perfekt")).toBe("Er hat das Paket gebracht.");
    expect(satz("denken", "praeteritum")).toBe("Er dachte an den Urlaub.");
  });

  it("berücksichtigt den Umlautwechsel im Präsens", () => {
    expect(satz("fahren", "praesens")).toBe("Er fährt nach Berlin.");
    expect(satz("laufen", "praesens")).toBe("Er läuft durch den Park.");
    expect(satz("tragen", "praesens")).toBe("Er trägt den Koffer.");
  });

  it("berücksichtigt den e-i-Wechsel", () => {
    expect(satz("nehmen", "praesens")).toBe("Er nimmt den Bus.");
    expect(satz("lesen", "praesens")).toBe("Er liest ein Buch.");
    expect(satz("helfen", "praesens")).toBe("Er hilft dem Freund.");
  });

  it("kennt das unregelmäßige Präsens von wissen", () => {
    expect(satz("wissen", "praesens")).toBe("Er weiß die Antwort.");
  });
});

describe("Subjekt", () => {
  it("schreibt das Subjekt am Satzanfang groß", () => {
    expect(satz("lesen", "praesens", "sie")).toBe("Sie liest ein Buch.");
  });

  it("lässt bereits großgeschriebene Subjekte unverändert", () => {
    expect(satz("lesen", "praesens", "Lara")).toBe("Lara liest ein Buch.");
  });

  it("kommt mit mehrteiligen Subjekten klar", () => {
    expect(satz("lesen", "praesens", "der Junge")).toBe("Der Junge liest ein Buch.");
  });
});

describe("Vollständigkeit über das ganze Lexikon", () => {
  it("erzeugt für jedes Verb in jeder Zeitform einen Satz", () => {
    for (const verb of VERBS) {
      for (const tense of TENSES) {
        const text = sentenceText(buildSentence(verb, "er", tense));
        expect(text.endsWith("."), `${verb.infinitiv}/${tense}`).toBe(true);
        expect(text.length, `${verb.infinitiv}/${tense}`).toBeGreaterThan(6);
        expect(text, `${verb.infinitiv}/${tense}`).not.toMatch(/\s{2,}/);
      }
    }
  });

  it("nennt das Verb nie doppelt", () => {
    for (const verb of VERBS) {
      const perfekt = sentenceText(buildSentence(verb, "er", "perfekt"));
      expect(perfekt.split(verb.partizip2).length - 1, verb.infinitiv).toBe(1);
    }
  });
});
