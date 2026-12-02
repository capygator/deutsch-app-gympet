/**
 * Eine Runde in einer Region.
 *
 * Sitzungsdaten leben hier und nicht im Spielstand: laufende Runde, Combo,
 * Bearbeitungsdauer. In den Spielstand geht nur das Ergebnis jeder Antwort.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { exercisesForTopic } from "@/content/bank";
import type { Exercise } from "@/content/schema";
import { TOPICS, TOPIC_IDS } from "@/content/topics";
import type { TopicId } from "@/content/topics";
import { grade } from "@/engine/grade";
import type { Answer, GradeResult, TokenAssignment } from "@/engine/grade";
import { mulberry32 } from "@/engine/random";
import { selectExercises } from "@/engine/select";
import { useGame } from "@/progress/gameContext";
import type { RoundEffect } from "@/progress/actions";
import { HeroRail } from "@/ui/components/HeroRail";
import { LevelUpOverlay } from "@/ui/components/LevelUpOverlay";
import type { LevelUpInfo } from "@/ui/components/LevelUpOverlay";
import { MultipleChoiceView } from "@/ui/exercises/MultipleChoiceView";
import { TapClassifyView } from "@/ui/exercises/TapClassifyView";

/** Aufgaben pro Runde. Drei Runden ergeben die angepeilten 15 Minuten am Tag. */
export const ROUND_SIZE = 8;

type Draft =
  | { type: "tap-classify"; assignments: TokenAssignment[] }
  | { type: "multiple-choice"; optionId: string | null };

function emptyDraft(exercise: Exercise): Draft {
  return exercise.type === "tap-classify"
    ? { type: "tap-classify", assignments: [] }
    : { type: "multiple-choice", optionId: null };
}

export function QuestScreen() {
  const { topicId } = useParams();
  const { save, answer, finishRound } = useGame();

  const topic = TOPIC_IDS.includes(topicId as TopicId) ? TOPICS[topicId as TopicId] : undefined;

  const [round] = useState<Exercise[]>(() => {
    if (!topic) return [];
    return selectExercises({
      exercises: exercisesForTopic(topic.id),
      mastery: save.mastery,
      count: ROUND_SIZE,
      now: new Date(),
      random: mulberry32(Date.now() >>> 0),
    });
  });

  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [combo, setCombo] = useState(0);
  const [levelUp, setLevelUp] = useState<LevelUpInfo | null>(null);
  const [tally, setTally] = useState({ correct: 0, xp: 0 });
  const [roundEffect, setRoundEffect] = useState<RoundEffect | null>(null);
  // Startzeit wird im Effekt gesetzt, nicht im Render: performance.now() ist
  // keine reine Funktion.
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, [index]);

  const exercise = round[index];
  const current = useMemo(
    () => draft ?? (exercise ? emptyDraft(exercise) : null),
    [draft, exercise]
  );

  if (!topic) {
    return <Hinweis titel="Diese Region gibt es nicht." />;
  }

  if (!save.regions[topic.id].unlocked) {
    return <Hinweis titel={`${topic.title} ist noch verschlossen.`} />;
  }

  if (round.length === 0) {
    return <Hinweis titel={`${topic.title} hat noch keine Aufgaben.`} />;
  }

  const finished = index >= round.length;

  const ready =
    current !== null &&
    (current.type === "multiple-choice"
      ? current.optionId !== null
      : current.assignments.length > 0);

  const check = () => {
    if (!exercise || !current || result) return;

    const given: Answer =
      current.type === "multiple-choice"
        ? { type: "multiple-choice", optionId: current.optionId }
        : { type: "tap-classify", assignments: current.assignments };

    const graded = grade(exercise, given);
    setResult(graded);

    const nextCombo = graded.correct ? combo + 1 : 0;
    const effect = answer({
      exercise,
      correct: graded.correct,
      comboStreak: nextCombo,
      ms: startedAt.current === 0 ? 0 : performance.now() - startedAt.current,
    });

    setCombo(nextCombo);
    setTally((previous) => ({
      correct: previous.correct + (graded.correct ? 1 : 0),
      xp: previous.xp + effect.xpGained,
    }));

    if (effect.levelsGained > 0) {
      setLevelUp({ level: effect.newLevel, unlocked: effect.unlocked });
    }
  };

  const next = () => {
    // Die letzte Antwort steht zu diesem Zeitpunkt schon in tally: check() und
    // next() sind zwei getrennte Klicks, dazwischen liegt ein Render.
    if (topic && index + 1 >= round.length) {
      setRoundEffect(
        finishRound({ topicId: topic.id, correct: tally.correct, total: round.length })
      );
    }

    setIndex((previous) => previous + 1);
    setDraft(null);
    setResult(null);
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row lg:p-8">
      <HeroRail />

      <main className="min-w-0 flex-1">
        <header className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <Link
              to="/"
              className="font-display text-xs tracking-[0.18em] text-pergament-matt hover:text-messing"
            >
              ◀ ZUR KARTE
            </Link>
            <h1 className="font-display text-3xl tracking-[0.06em] sm:text-4xl">{topic.title}</h1>
          </div>

          <div className="flex items-center gap-4">
            {combo >= 3 && (
              <span className="platte-klein bg-messing px-3 py-1 font-display text-sm tracking-[0.12em] text-nacht">
                {combo}ER-SERIE
              </span>
            )}
            <span className="font-display text-sm tracking-[0.14em] text-pergament-matt">
              {finished ? `${round.length} / ${round.length}` : `${index + 1} / ${round.length}`}
            </span>
          </div>
        </header>

        {finished ? (
          <RundenEnde correct={tally.correct} total={round.length} xp={tally.xp} effect={roundEffect} />
        ) : (
          exercise &&
          current && (
            <section className="platte bg-stein/70 p-6 ring-1 ring-messing/20 sm:p-8">
              <h2 className="font-display mb-6 text-xl tracking-[0.04em] text-messing sm:text-2xl">
                {exercise.prompt}
              </h2>

              {exercise.type === "tap-classify" && current.type === "tap-classify" ? (
                <TapClassifyView
                  key={exercise.id}
                  exercise={exercise}
                  assignments={current.assignments}
                  onAssignmentsChange={(assignments) =>
                    setDraft({ type: "tap-classify", assignments })
                  }
                  result={result?.type === "tap-classify" ? result : null}
                  disabled={result !== null}
                />
              ) : exercise.type === "multiple-choice" && current.type === "multiple-choice" ? (
                <MultipleChoiceView
                  key={exercise.id}
                  exercise={exercise}
                  selectedOptionId={current.optionId}
                  onSelect={(optionId) => setDraft({ type: "multiple-choice", optionId })}
                  result={result?.type === "multiple-choice" ? result : null}
                  disabled={result !== null}
                />
              ) : null}

              {exercise.hint && !result && (
                <p className="mt-6 text-sm text-pergament-matt">Tipp: {exercise.hint}</p>
              )}

              {result && (
                <div
                  className={[
                    "platte-klein mt-7 border-l-4 p-4",
                    result.correct
                      ? "border-l-treffer bg-treffer/10"
                      : "border-l-daneben bg-daneben/10",
                  ].join(" ")}
                  role="status"
                >
                  <p className="font-display text-lg tracking-[0.1em]">
                    {result.correct ? "RICHTIG" : "DANEBEN"}
                  </p>
                  <p className="mt-1 leading-relaxed">{exercise.explanation}</p>
                </div>
              )}

              <div className="mt-7 flex justify-end">
                {result ? (
                  <button
                    type="button"
                    onClick={next}
                    className="platte-klein bg-messing px-7 py-3 font-display tracking-[0.14em] text-nacht transition hover:bg-messing-glut"
                  >
                    {index + 1 >= round.length ? "RUNDE BEENDEN" : "WEITER"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={check}
                    disabled={!ready}
                    className="platte-klein bg-messing px-7 py-3 font-display tracking-[0.14em] text-nacht transition hover:bg-messing-glut disabled:cursor-not-allowed disabled:bg-stein-hell disabled:text-pergament-matt"
                  >
                    PRÜFEN
                  </button>
                )}
              </div>
            </section>
          )
        )}
      </main>

      <LevelUpOverlay info={levelUp} onClose={() => setLevelUp(null)} />
    </div>
  );
}

function RundenEnde({
  correct,
  total,
  xp,
  effect,
}: {
  correct: number;
  total: number;
  xp: number;
  effect: RoundEffect | null;
}) {
  const unlocked = effect?.unlockedTopicId ? TOPICS[effect.unlockedTopicId] : null;

  return (
    <section className="platte bg-stein/70 p-8 text-center ring-1 ring-messing/20">
      <p className="font-display text-4xl tracking-[0.08em]">
        {effect?.perfect ? "FEHLERFREI" : "RUNDE GESCHAFFT"}
      </p>
      <p className="mt-4 text-lg">
        {correct} von {total} richtig · <span className="text-messing">{xp} XP</span>
      </p>

      {unlocked ? (
        <motion.div
          className="platte-klein mt-7 bg-messing px-5 py-5 text-nacht"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <p className="font-display text-sm tracking-[0.2em]">NEUE REGION OFFEN</p>
          <p className="font-display mt-1 text-2xl tracking-[0.04em]">{unlocked.title}</p>
          <p className="mt-1 text-sm">{unlocked.subtitle}</p>
        </motion.div>
      ) : effect?.perfect ? (
        <p className="mt-6 text-sm text-pergament-matt">
          Keine Region mehr zu öffnen – diese hier ist schon frei.
        </p>
      ) : (
        <p className="mt-6 text-sm text-pergament-matt">
          Für die nächste Region brauchst du eine Runde ohne einen einzigen Fehler.
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="platte-klein bg-messing px-6 py-3 font-display tracking-[0.14em] text-nacht transition hover:bg-messing-glut"
        >
          ZUR KARTE
        </Link>
      </div>
    </section>
  );
}

function Hinweis({ titel }: { titel: string }) {
  return (
    <div className="mx-auto max-w-xl p-8 text-center">
      <p className="font-display text-2xl">{titel}</p>
      <Link
        to="/"
        className="platte-klein mt-6 inline-block bg-messing px-6 py-3 font-display tracking-[0.14em] text-nacht"
      >
        ZUR KARTE
      </Link>
    </div>
  );
}
