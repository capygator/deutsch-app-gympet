/**
 * Eine Runde in einer Region.
 *
 * Sitzungsdaten leben in <Runde> und nicht im Spielstand: laufende Runde,
 * Combo, Bearbeitungsdauer. In den Spielstand geht nur das Ergebnis jeder
 * Antwort und am Ende der Lauf selbst.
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
import { selectExercises } from "@/engine/select";
import { RARITY_LABELS } from "@/game/items";
import { pointsToClear } from "@/progress/actions";
import type { RoundEffect } from "@/progress/actions";
import { useGame } from "@/progress/gameContext";
import { HeroRail } from "@/ui/components/HeroRail";
import { LevelUpOverlay } from "@/ui/components/LevelUpOverlay";
import type { LevelUpInfo } from "@/ui/components/LevelUpOverlay";
import { MultipleChoiceView } from "@/ui/exercises/MultipleChoiceView";
import { TapClassifyView } from "@/ui/exercises/TapClassifyView";
import { BucketSortView } from "@/ui/exercises/BucketSortView";
import { ClozeTilesView } from "@/ui/exercises/ClozeTilesView";
import { TransformTilesView } from "@/ui/exercises/TransformTilesView";
import { useKlang } from "@/ui/useKlang";

/** Aufgaben pro Runde. Drei Runden ergeben die angepeilten 15 Minuten am Tag. */
export const ROUND_SIZE = 8;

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

export function QuestScreen() {
  const { topicId } = useParams();
  const { save } = useGame();

  // Hochzählen remountet <Runde> und setzt damit Runde, Index, Combo,
  // Ergebnis und Punktestand in einem Schritt zurück.
  const [roundNr, setRoundNr] = useState(0);

  const topic = TOPIC_IDS.includes(topicId as TopicId) ? TOPICS[topicId as TopicId] : undefined;

  if (!topic) return <Hinweis titel="Diese Region gibt es nicht." />;
  if (!save.regions[topic.id].unlocked) {
    return <Hinweis titel={`${topic.title} ist noch verschlossen.`} />;
  }
  if (exercisesForTopic(topic.id).length === 0) {
    return <Hinweis titel={`${topic.title} hat noch keine Aufgaben.`} />;
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row lg:p-8">
      <HeroRail />
      {/* Die Region gehört in den key: Sonst bliebe beim Wechsel von einer
          Region zur anderen die alte Runde stehen, weil roundNr sich nicht
          ändert und <Runde> deshalb nicht neu gemountet wird. */}
      <Runde
        key={`${topic.id}-${roundNr}`}
        topic={topic}
        onNochmal={() => setRoundNr((n) => n + 1)}
      />
    </div>
  );
}

function Runde({ topic, onNochmal }: { topic: Topic; onNochmal: () => void }) {
  const { save, answer, finishRound } = useGame();
  const klang = useKlang();

  const [round] = useState<Exercise[]>(() =>
    selectExercises({
      exercises: exercisesForTopic(topic.id),
      mastery: save.mastery,
      count: ROUND_SIZE,
      now: new Date(),
      random: mulberry32(Date.now() >>> 0),
    })
  );

  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [combo, setCombo] = useState(0);
  const [levelUp, setLevelUp] = useState<LevelUpInfo | null>(null);
  const [tally, setTally] = useState({ correct: 0, xp: 0 });
  const [roundEffect, setRoundEffect] = useState<RoundEffect | null>(null);

  // Startzeit im Effekt, nicht im Render: performance.now() ist nicht rein.
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = performance.now();
  }, [index]);

  const exercise = round[index];
  const current = useMemo(
    () => draft ?? (exercise ? emptyDraft(exercise) : null),
    [draft, exercise]
  );

  const finished = index >= round.length;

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

    // Der Levelaufstieg verdrängt den Richtig-Ton, statt über ihm zu liegen:
    // XP gibt es nur für richtige Antworten, das Urteil geht also nicht
    // verloren - und zwei Klänge gleichzeitig sind nur Lärm.
    klang(effect.levelsGained > 0 ? "levelup" : graded.correct ? "richtig" : "falsch");
  };

  const next = () => {
    // Genau einmal pro Runde, im Klick-Handler der letzten Aufgabe. Niemals in
    // einem Effekt: React führt Effekte in der Entwicklung doppelt aus, das
    // ergäbe zwei Einträge in der Bestenliste.
    if (index + 1 >= round.length) {
      const effect = finishRound({
        topicId: topic.id,
        correct: tally.correct,
        total: round.length,
      });
      setRoundEffect(effect);
      if (effect.loot) klang("truhe");
    }

    setIndex((previous) => previous + 1);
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

  return (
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
        <RundenEnde
          points={tally.correct}
          total={round.length}
          xp={tally.xp}
          effect={roundEffect}
          onNochmal={onNochmal}
        />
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

      <LevelUpOverlay info={levelUp} onClose={() => setLevelUp(null)} />
    </main>
  );
}

function RundenEnde({
  points,
  total,
  xp,
  effect,
  onNochmal,
}: {
  points: number;
  total: number;
  xp: number;
  effect: RoundEffect | null;
  onNochmal: () => void;
}) {
  const unlocked = effect?.unlockedTopicId ? TOPICS[effect.unlockedTopicId] : null;
  const noetig = pointsToClear(total);

  const ueberschrift = effect?.perfect
    ? "FEHLERFREI"
    : effect?.cleared
      ? "GESCHAFFT"
      : "KNAPP DANEBEN";

  return (
    <section className="platte bg-stein/70 p-8 text-center ring-1 ring-messing/20">
      <p className="font-display text-4xl tracking-[0.08em]">{ueberschrift}</p>
      <p className="mt-4 text-lg">
        <span className="text-messing">
          {points} von {total} Punkten
        </span>{" "}
        · {xp} XP
      </p>

      {effect?.loot && <Truhe loot={effect.loot} />}

      {effect?.isRecord && (
        <motion.p
          className="platte-klein mx-auto mt-5 inline-block bg-messing px-4 py-2 font-display text-sm tracking-[0.18em] text-nacht"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 18 }}
        >
          ★ NEUER REKORD
        </motion.p>
      )}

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
      ) : effect?.cleared ? (
        <p className="mt-6 text-sm text-pergament-matt">
          Die nächste Region ist schon offen. Schlag deinen Rekord.
        </p>
      ) : (
        <p className="mt-6 text-sm text-pergament-matt">
          Für die nächste Region brauchst du {noetig} von {total} Punkten.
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
          to="/bestenliste"
          className="platte-klein bg-nacht-tief/70 px-6 py-3 font-display tracking-[0.14em] text-pergament transition hover:bg-stein-hell"
        >
          BESTENLISTE
        </Link>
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

/** Die Truhe am Rundenende. Ein Fund, oder XP wenn schon alles gesammelt ist. */
function Truhe({ loot }: { loot: NonNullable<RoundEffect["loot"]> }) {
  const { save } = useGame();
  const farbe: Record<string, string> = {
    haeufig: "ring-pergament-matt/40",
    selten: "ring-wortart-nomen",
    episch: "ring-wortart-pronomen",
    legendaer: "ring-messing",
  };

  return (
    <motion.div
      className={[
        "platte-klein mt-6 bg-nacht-tief/70 px-5 py-4 ring-2",
        loot.rarity ? farbe[loot.rarity] : "ring-pergament-matt/40",
      ].join(" ")}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 22 }}
    >
      <p className="font-display text-xs tracking-[0.2em] text-pergament-matt">TRUHE</p>
      {loot.item ? (
        <>
          <p className="font-display mt-1 text-2xl tracking-[0.04em]">{loot.item.name}</p>
          <p className="mt-1 text-sm text-pergament-matt">
            {loot.rarity ? RARITY_LABELS[loot.rarity] : ""} ·{" "}
            {save.hero.equipped[loot.item.slot] === loot.item.id
              ? "sofort angelegt"
              : "liegt im Inventar"}
          </p>
        </>
      ) : (
        <p className="mt-1 text-lg">
          Alles gefunden – dafür <span className="text-messing">{loot.xpBonus} XP</span>
        </p>
      )}
    </motion.div>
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
