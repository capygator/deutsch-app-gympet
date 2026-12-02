/**
 * Boss-Kampf einer Region.
 *
 * Unterschiede zur normalen Runde: mehr Aufgaben, quer durch alle Skill-Tags,
 * keine Tipps, drei Leben. Verlieren kostet nichts - die Antworten sind
 * trotzdem in Lernstand und XP eingeflossen.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { exercisesForTopic } from "@/engine/exerciseBank";
import type { Exercise } from "@/content/schema";
import { TOPICS, TOPIC_IDS } from "@/content/topics";
import type { Topic, TopicId } from "@/content/topics";
import { grade } from "@/engine/grade";
import type { Answer, GradeResult, TokenAssignment } from "@/engine/grade";
import { mulberry32 } from "@/engine/random";
import { selectBossExercises } from "@/engine/select";
import { RARITY_LABELS } from "@/game/items";
import { BOSS_LIVES, BOSS_SIZE, bossAvailable } from "@/progress/boss";
import type { BossEffect } from "@/progress/boss";
import { useGame } from "@/progress/gameContext";
import { MultipleChoiceView } from "@/ui/exercises/MultipleChoiceView";
import { TapClassifyView } from "@/ui/exercises/TapClassifyView";
import { BucketSortView } from "@/ui/exercises/BucketSortView";
import { ClozeTilesView } from "@/ui/exercises/ClozeTilesView";
import { TransformTilesView } from "@/ui/exercises/TransformTilesView";
import { useKlang } from "@/ui/useKlang";

type Draft =
  | { type: "tap-classify"; assignments: TokenAssignment[] }
  | { type: "multiple-choice"; optionId: string | null }
  | { type: "transform-tiles"; order: number[] }
  | { type: "cloze-tiles"; filled: (number | null)[] }
  | { type: "bucket-sort"; placed: (string | null)[] };

function emptyDraft(exercise: Exercise): Draft {
  switch (exercise.type) {
    case "tap-classify":
      return { type: "tap-classify", assignments: [] };
    case "multiple-choice":
      return { type: "multiple-choice", optionId: null };
    case "transform-tiles":
      return { type: "transform-tiles", order: [] };
    case "cloze-tiles":
      return { type: "cloze-tiles", filled: exercise.solution.map(() => null) };
    case "bucket-sort":
      return { type: "bucket-sort", placed: exercise.items.map(() => null) };
  }
}

export function BossScreen() {
  const { topicId } = useParams();
  const { save } = useGame();
  const [versuch, setVersuch] = useState(0);

  const topic = TOPIC_IDS.includes(topicId as TopicId) ? TOPICS[topicId as TopicId] : undefined;

  if (!topic) return <Hinweis titel="Diesen Boss gibt es nicht." />;
  if (!bossAvailable(save, topic.id)) {
    return (
      <Hinweis
        titel={`Der Boss von ${topic.title} zeigt sich noch nicht.`}
        text="Schaff zuerst eine Runde in dieser Region mit mindestens 6 von 8 Punkten."
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-5 lg:p-8">
      <Kampf
        key={`${topic.id}-${versuch}`}
        topic={topic}
        onNochmal={() => setVersuch((n) => n + 1)}
      />
    </div>
  );
}

function Kampf({ topic, onNochmal }: { topic: Topic; onNochmal: () => void }) {
  const { answer, finishBoss } = useGame();
  const klang = useKlang();

  const [kampf] = useState<Exercise[]>(() =>
    selectBossExercises({
      exercises: exercisesForTopic(topic.id),
      count: BOSS_SIZE,
      random: mulberry32(Date.now() >>> 0),
    })
  );

  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [effect, setEffect] = useState<BossEffect | null>(null);
  const [vorbei, setVorbei] = useState(false);

  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = performance.now();
  }, [index]);

  const exercise = kampf[index];
  const current = useMemo(
    () => draft ?? (exercise ? emptyDraft(exercise) : null),
    [draft, exercise]
  );

  const ready =
    current !== null &&
    (current.type === "multiple-choice"
      ? current.optionId !== null
      : current.type === "tap-classify"
        ? current.assignments.length > 0
        : current.type === "transform-tiles"
          ? current.order.length > 0
          : current.type === "cloze-tiles"
            ? current.filled.every((wert) => wert !== null)
            : current.placed.every((wert) => wert !== null));

  const check = () => {
    if (!exercise || !current || result) return;

    const given: Answer =
      current.type === "multiple-choice"
        ? { type: "multiple-choice", optionId: current.optionId }
        : current.type === "tap-classify"
          ? { type: "tap-classify", assignments: current.assignments }
          : current.type === "transform-tiles"
            ? { type: "transform-tiles", order: current.order }
            : current.type === "cloze-tiles"
              ? { type: "cloze-tiles", filled: current.filled }
              : { type: "bucket-sort", placed: current.placed };

    const graded = grade(exercise, given);
    setResult(graded);

    const nextCombo = graded.correct ? combo + 1 : 0;
    answer({
      exercise,
      correct: graded.correct,
      comboStreak: nextCombo,
      ms: startedAt.current === 0 ? 0 : performance.now() - startedAt.current,
    });

    setCombo(nextCombo);
    if (!graded.correct) setMistakes((m) => m + 1);
    klang(graded.correct ? "richtig" : "falsch");
  };

  const next = () => {
    const beantwortet = index + 1;
    const ende = mistakes >= BOSS_LIVES || beantwortet >= kampf.length;

    if (ende) {
      // Genau einmal pro Kampf, im Klick-Handler - nie in einem Effekt.
      const ergebnis = finishBoss({ topicId: topic.id, mistakes, answered: beantwortet });
      setEffect(ergebnis);
      setVorbei(true);
      if (ergebnis.passed) klang(ergebnis.loot ? "truhe" : "levelup");
      return;
    }

    setIndex(beantwortet);
    setDraft(null);
    setResult(null);
  };
  // Enter statt Mausklick: prüfen, danach weiter. Ohne das braucht jede
  // einzelne Antwort einen Griff zur Maus.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      // Liegt ein Overlay obenauf, gehört Enter dessen Knopf.
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      if (result) next();
      else if (ready) check();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const leben = Math.max(0, BOSS_LIVES - mistakes);

  if (vorbei) {
    return <Ergebnis topic={topic} effect={effect} mistakes={mistakes} onNochmal={onNochmal} />;
  }

  if (!exercise || !current) {
    return <Hinweis titel={`${topic.title} hat zu wenige Aufgaben für einen Boss-Kampf.`} />;
  }

  return (
    <main>
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <Link
            to="/"
            className="font-display text-xs tracking-[0.18em] text-pergament-matt hover:text-messing"
          >
            ◀ ZUR KARTE
          </Link>
          <h1 className="font-display text-3xl tracking-[0.06em] sm:text-4xl">
            BOSS · {topic.title}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1" aria-label={`${leben} von ${BOSS_LIVES} Leben`}>
            {Array.from({ length: BOSS_LIVES }, (_, i) => (
              <span
                key={i}
                className={[
                  "hexagon h-6 w-5",
                  i < leben ? "bg-daneben" : "bg-stein-hell",
                ].join(" ")}
                aria-hidden="true"
              />
            ))}
          </span>
          <span className="font-display text-sm tracking-[0.14em] text-pergament-matt">
            {index + 1} / {kampf.length}
          </span>
        </div>
      </header>

      <section className="platte bg-stein/70 p-6 ring-1 ring-daneben/30 sm:p-8">
        <h2 className="font-display mb-6 text-xl tracking-[0.04em] text-messing sm:text-2xl">
          {exercise.prompt}
        </h2>

        {exercise.type === "tap-classify" && current.type === "tap-classify" ? (
          <TapClassifyView
            key={exercise.id}
            exercise={exercise}
            assignments={current.assignments}
            onAssignmentsChange={(assignments) => setDraft({ type: "tap-classify", assignments })}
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
        ) : exercise.type === "transform-tiles" && current.type === "transform-tiles" ? (
          <TransformTilesView
            key={exercise.id}
            exercise={exercise}
            order={current.order}
            onOrderChange={(order) => setDraft({ type: "transform-tiles", order })}
            result={result?.type === "transform-tiles" ? result : null}
            disabled={result !== null}
          />
        ) : exercise.type === "cloze-tiles" && current.type === "cloze-tiles" ? (
          <ClozeTilesView
            key={exercise.id}
            exercise={exercise}
            filled={current.filled}
            onFilledChange={(filled) => setDraft({ type: "cloze-tiles", filled })}
            result={result?.type === "cloze-tiles" ? result : null}
            disabled={result !== null}
          />
        ) : exercise.type === "bucket-sort" && current.type === "bucket-sort" ? (
          <BucketSortView
            key={exercise.id}
            exercise={exercise}
            placed={current.placed}
            onPlacedChange={(placed) => setDraft({ type: "bucket-sort", placed })}
            result={result?.type === "bucket-sort" ? result : null}
            disabled={result !== null}
          />
        ) : null}

        {/* Im Boss-Kampf gibt es bewusst keine Tipps. */}

        {result && (
          <div
            className={[
              "platte-klein mt-7 border-l-4 p-4",
              result.correct ? "border-l-treffer bg-treffer/10" : "border-l-daneben bg-daneben/10",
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
              {mistakes >= BOSS_LIVES || index + 1 >= kampf.length ? "KAMPF BEENDEN" : "WEITER"}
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
    </main>
  );
}

function Ergebnis({
  topic,
  effect,
  mistakes,
  onNochmal,
}: {
  topic: Topic;
  effect: BossEffect | null;
  mistakes: number;
  onNochmal: () => void;
}) {
  const gewonnen = effect?.passed === true;

  return (
    <section
      className={[
        "platte bg-stein/70 p-8 text-center ring-1",
        gewonnen ? "ring-messing/50" : "ring-daneben/40",
      ].join(" ")}
    >
      <p className="font-display text-4xl tracking-[0.08em]">
        {gewonnen ? "BOSS BESIEGT" : "BOSS GEWINNT"}
      </p>
      <p className="mt-3 text-lg text-pergament-matt">
        {gewonnen
          ? `${topic.title} ist gemeistert.`
          : `${mistakes} Fehler – ${BOSS_LIVES - 1} wären erlaubt gewesen. Die Antworten zählen trotzdem für deinen Lernstand.`}
      </p>

      {gewonnen && effect?.loot?.item && (
        <motion.div
          className="platte-klein mt-7 bg-messing px-5 py-5 text-nacht"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <p className="font-display text-xs tracking-[0.2em]">BEUTE DES BOSSES</p>
          <p className="font-display mt-1 text-2xl tracking-[0.04em]">{effect.loot.item.name}</p>
          <p className="mt-1 text-sm">
            {effect.loot.rarity ? RARITY_LABELS[effect.loot.rarity] : ""}
          </p>
        </motion.div>
      )}

      {gewonnen && effect?.loot && !effect.loot.item && (
        <p className="mt-6 text-pergament-matt">
          Alles gefunden – dafür{" "}
          <span className="text-messing">{effect.loot.xpBonus} XP</span>
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onNochmal}
          className="platte-klein bg-messing px-6 py-3 font-display tracking-[0.14em] text-nacht transition hover:bg-messing-glut"
        >
          NOCHMAL
        </button>
        <Link
          to="/"
          className="platte-klein bg-nacht-tief/70 px-6 py-3 font-display tracking-[0.14em] text-pergament transition hover:bg-stein-hell"
        >
          ZUR KARTE
        </Link>
      </div>
    </section>
  );
}

function Hinweis({ titel, text }: { titel: string; text?: string }) {
  return (
    <div className="mx-auto max-w-xl p-8 text-center">
      <p className="font-display text-2xl">{titel}</p>
      {text && <p className="mt-3 text-pergament-matt">{text}</p>}
      <Link
        to="/"
        className="platte-klein mt-6 inline-block bg-messing px-6 py-3 font-display tracking-[0.14em] text-nacht"
      >
        ZUR KARTE
      </Link>
    </div>
  );
}
