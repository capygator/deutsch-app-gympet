/**
 * Content-Linter für die Aufgabenbank.
 *
 * Laeuft als Test, nicht zur Laufzeit. Er ist die Hauptabsicherung gegen das
 * größte Risiko des Projekts: eine Aufgabe, die strukturell kaputt ist oder
 * mehr als eine richtige Antwort zulässt.
 */

import { MIN_EXERCISES_PER_TOPIC, RAW_EXERCISE_BANK } from "./exerciseBank";
import { isPunctuationToken } from "@/content/tokens";
import { exerciseBankSchema } from "@/content/schema";
import type { Exercise } from "@/content/schema";
import { TOPICS } from "@/content/topics";
import type { TopicId } from "@/content/topics";

export type ContentProblem = {
  /** Aufgaben-ID oder Thema, damit der Fehler sofort auffindbar ist. */
  where: string;
  message: string;
};

/** Vergleichsform für Antworttexte: findet "Das Schwimmen." und "das schwimmen". */
export function normalizeAnswerText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s.,!?;:„“”"'»«]/g, "")
    .trim();
}

export function validateContent(): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const seenIds = new Set<string>();

  for (const [topicId, raw] of Object.entries(RAW_EXERCISE_BANK)) {
    const parsed = exerciseBankSchema.safeParse(raw);

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        problems.push({
          where: `${topicId}[${issue.path.join(".")}]`,
          message: issue.message,
        });
      }
      continue;
    }

    const exercises = parsed.data;

    if (exercises.length < MIN_EXERCISES_PER_TOPIC) {
      problems.push({
        where: topicId,
        message: `nur ${exercises.length} Aufgaben, mindestens ${MIN_EXERCISES_PER_TOPIC} nötig`,
      });
    }

    for (const exercise of exercises) {
      if (seenIds.has(exercise.id)) {
        problems.push({ where: exercise.id, message: "ID kommt mehrfach vor" });
      }
      seenIds.add(exercise.id);

      if (exercise.topicId !== topicId) {
        problems.push({
          where: exercise.id,
          message: `topicId "${exercise.topicId}" passt nicht zur Datei "${topicId}"`,
        });
      }

      const topicTags = TOPICS[topicId as TopicId].skillTags;
      for (const tag of exercise.skillTags) {
        if (!topicTags.includes(tag)) {
          problems.push({
            where: exercise.id,
            message: `Skill-Tag "${tag}" gehört nicht zum Thema "${topicId}"`,
          });
        }
      }

      problems.push(...checkExercise(exercise));
    }
  }

  return problems;
}

function checkExercise(exercise: Exercise): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const at = (message: string) => problems.push({ where: exercise.id, message });

  if (exercise.explanation.length < 20) {
    at("Erklärung ist zu kurz, um etwas zu erklären");
  }

  if (exercise.type === "multiple-choice") {
    const optionIds = exercise.options.map((option) => option.id);
    if (new Set(optionIds).size !== optionIds.length) {
      at("Options-IDs sind nicht eindeutig");
    }

    const correct = exercise.options.find((option) => option.id === exercise.correctOptionId);
    if (!correct) {
      at(`correctOptionId "${exercise.correctOptionId}" gibt es nicht in den Optionen`);
    } else {
      const duplicates = exercise.options.filter(
        (option) =>
          option.id !== correct.id &&
          normalizeAnswerText(option.text) === normalizeAnswerText(correct.text)
      );
      if (duplicates.length > 0) {
        at("ein Distraktor ist textgleich mit der richtigen Antwort");
      }
    }
  }

  if (exercise.type === "tap-classify") {
    const categoryIds = exercise.categories.map((category) => category.id);
    if (new Set(categoryIds).size !== categoryIds.length) {
      at("Kategorie-IDs sind nicht eindeutig");
    }

    const usedTokenIndices = new Set<number>();
    const usedCategoryIds = new Set<string>();

    for (const entry of exercise.solution) {
      if (entry.tokenIndex >= exercise.tokens.length) {
        at(`solution verweist auf tokenIndex ${entry.tokenIndex}, es gibt nur ${exercise.tokens.length} Tokens`);
        continue;
      }

      if (usedTokenIndices.has(entry.tokenIndex)) {
        at(`tokenIndex ${entry.tokenIndex} ist mehrfach zugeordnet`);
      }
      usedTokenIndices.add(entry.tokenIndex);

      if (!categoryIds.includes(entry.categoryId)) {
        at(`Kategorie "${entry.categoryId}" ist in categories nicht definiert`);
      }
      usedCategoryIds.add(entry.categoryId);

      const token = exercise.tokens[entry.tokenIndex];
      if (token && isPunctuationToken(token)) {
        at(`Satzzeichen "${token}" (Index ${entry.tokenIndex}) darf nicht zugeordnet werden`);
      }
    }

    for (const category of exercise.categories) {
      if (!usedCategoryIds.has(category.id)) {
        at(`Kategorie "${category.id}" kommt in der Lösung nicht vor`);
      }
    }

    if (exercise.solution.length >= exercise.tokens.length) {
      at("alle Tokens sind zugeordnet, die Aufgabe hat keine Entscheidung");
    }
  }

  if (exercise.type === "transform-tiles") {
    for (const index of exercise.solution) {
      if (index >= exercise.tiles.length) {
        at(`solution verweist auf Kachel ${index}, es gibt nur ${exercise.tiles.length}`);
      }
    }

    if (new Set(exercise.solution).size !== exercise.solution.length) {
      at("eine Kachel kommt in der Lösung mehrfach vor");
    }

    if (exercise.tiles.length <= exercise.solution.length) {
      at("keine überzählige Kachel - die Aufgabe hat keine echte Entscheidung");
    }

    const geloest = exercise.solution
      .map((index) => exercise.tiles[index] ?? "")
      .join(" ")
      .trim();

    if (geloest.length === 0) {
      at("die Lösung ergibt keinen Satz");
    }

    if (`${geloest}.` === exercise.sentence.trim()) {
      at("Lösung und Ausgangssatz sind gleich, es gibt nichts umzuformen");
    }
  }

  if (exercise.type === "cloze-tiles") {
    if (exercise.segments.length !== exercise.solution.length + 1) {
      at(
        `${exercise.solution.length} Lücken brauchen ${exercise.solution.length + 1} Satzteile, es sind ${exercise.segments.length}`
      );
    }

    for (const index of exercise.solution) {
      if (index >= exercise.options.length) {
        at(`solution verweist auf Kachel ${index}, es gibt nur ${exercise.options.length}`);
      }
    }

    if (exercise.options.length <= exercise.solution.length) {
      at("keine überzählige Kachel - die Aufgabe hat keine echte Entscheidung");
    }

    const texte = exercise.options.map((text) => normalizeAnswerText(text));
    if (new Set(texte).size !== texte.length) {
      at("zwei Kacheln sind textgleich, die Lösung wäre mehrdeutig");
    }
  }

  if (exercise.type === "bucket-sort") {
    if (exercise.items.length !== exercise.solution.length) {
      at(`${exercise.items.length} Wörter, aber ${exercise.solution.length} Lösungen`);
    }

    const eimer = exercise.buckets.map((bucket) => bucket.id);
    if (new Set(eimer).size !== eimer.length) {
      at("Eimer-IDs sind nicht eindeutig");
    }

    for (const bucket of exercise.solution) {
      if (!eimer.includes(bucket)) {
        at(`Lösung verweist auf Eimer "${bucket}", den es nicht gibt`);
      }
    }

    for (const bucket of eimer) {
      if (!exercise.solution.includes(bucket)) {
        at(`Eimer "${bucket}" bleibt leer - er wäre reine Dekoration`);
      }
    }

    const woerter = exercise.items.map((text) => normalizeAnswerText(text));
    if (new Set(woerter).size !== woerter.length) {
      at("ein Wort kommt doppelt vor, die Zuordnung wäre mehrdeutig");
    }
  }

  return problems;
}
