import { describe, expect, it } from "vitest";
import { EXERCISES, MIN_EXERCISES_PER_TOPIC, topicsWithContent } from "@/engine/exerciseBank";
import { TOPICS } from "@/content/topics";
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
