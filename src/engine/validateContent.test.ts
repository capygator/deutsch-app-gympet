import { describe, expect, it } from "vitest";
import { EXERCISES, MIN_EXERCISES_PER_TOPIC, topicsWithContent } from "@/engine/exerciseBank";
import { ALL_SKILL_TAGS, SKILL_TAG_LABELS, TOPICS } from "@/content/topics";
import { normalizeAnswerText, validateContent } from "./validateContent";

describe("Aufgabenbank", () => {
  it("hat keine Beanstandungen", () => {
    const problems = validateContent();
    const report = problems.map((p) => `${p.where}: ${p.message}`).join("\n");
    expect(report).toBe("");
  });

  it("enthält überhaupt Aufgaben", () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(MIN_EXERCISES_PER_TOPIC);
  });

  it("deckt jeden Skill-Tag der bespielten Themen mindestens einmal ab", () => {
    const covered = new Set(EXERCISES.flatMap((exercise) => exercise.skillTags));
    const missing = topicsWithContent()
      .flatMap((topicId) => TOPICS[topicId].skillTags)
      .filter((tag) => !covered.has(tag));
    expect(missing).toEqual([]);
  });
});

describe("normalizeAnswerText", () => {
  it("ignoriert Gross- und Kleinschreibung, Leerzeichen und Satzzeichen", () => {
    expect(normalizeAnswerText("Das Schwimmen.")).toBe(normalizeAnswerText("das schwimmen"));
    expect(normalizeAnswerText("„Adverb“")).toBe("adverb");
  });

  it("hält inhaltlich verschiedene Antworten auseinander", () => {
    expect(normalizeAnswerText("Adverb")).not.toBe(normalizeAnswerText("Adjektiv"));
  });
});

describe("Lernziel-Bezeichnungen", () => {
  it("hat für jeden Skill-Tag einen Klartext", () => {
    const ohne = ALL_SKILL_TAGS.filter((tag) => SKILL_TAG_LABELS[tag] === undefined);
    expect(ohne).toEqual([]);
  });

  it("führt keine Bezeichnung zu einem Tag, den es nicht gibt", () => {
    const bekannt = new Set(ALL_SKILL_TAGS);
    const verwaist = Object.keys(SKILL_TAG_LABELS).filter((tag) => !bekannt.has(tag));
    expect(verwaist).toEqual([]);
  });

  it("benutzt keine Tag-Kennung als Klartext", () => {
    const technisch = Object.entries(SKILL_TAG_LABELS)
      .filter(([, label]) => label.includes("."))
      .map(([tag]) => tag);
    expect(technisch).toEqual([]);
  });
});
