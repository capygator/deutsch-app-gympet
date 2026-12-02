/**
 * Bestenliste: die eigenen besten Läufe je Region.
 *
 * Es gibt keine fremden Spieler - der Gegner ist der eigene Rekord. Genau das
 * macht das Wiederholen einer Region interessant, und Wiederholen ist es, was
 * den Stoff sitzen lässt.
 */

import { Link } from "react-router-dom";
import { TOPICS_IN_ORDER } from "@/content/topics";
import type { TopicId } from "@/content/topics";
import { useGame } from "@/progress/gameContext";
import { bestRuns, personalBest, roundsPlayed, totalPoints } from "@/progress/leaderboard";
import type { Save } from "@/progress/save";
import { HeroRail } from "@/ui/components/HeroRail";

/** Höchstens so viele Läufe je Region. */
const EINTRAEGE = 10;

/** „1 Runde", aber „3 Runden". */
function runden(anzahl: number): string {
  return `${anzahl} ${anzahl === 1 ? "Runde" : "Runden"}`;
}

export function LeaderboardScreen() {
  const { save } = useGame();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row lg:p-8">
      <HeroRail />

      <main className="min-w-0 flex-1">
        <Link
          to="/"
          className="font-display text-xs tracking-[0.18em] text-pergament-matt hover:text-messing"
        >
          ◀ ZUR KARTE
        </Link>
        <h1 className="font-display text-4xl tracking-[0.06em] sm:text-5xl">BESTENLISTE</h1>

        <div className="mt-4 mb-7 flex flex-wrap gap-3">
          <Kennzahl wert={totalPoints(save)} einheit="Punkte gesamt" />
          <Kennzahl
            wert={roundsPlayed(save)}
            einheit={roundsPlayed(save) === 1 ? "Runde gespielt" : "Runden gespielt"}
          />
        </div>

        <div className="space-y-4">
          {TOPICS_IN_ORDER.map((topic) => (
            <RegionTabelle key={topic.id} save={save} topicId={topic.id} titel={topic.title} />
          ))}
        </div>
      </main>
    </div>
  );
}

function Kennzahl({ wert, einheit }: { wert: number; einheit: string }) {
  return (
    <p className="platte-klein bg-stein/70 px-4 py-3">
      <span className="font-display text-2xl text-messing">{wert}</span>{" "}
      <span className="text-sm text-pergament-matt">{einheit}</span>
    </p>
  );
}

function RegionTabelle({
  save,
  topicId,
  titel,
}: {
  save: Save;
  topicId: TopicId;
  titel: string;
}) {
  const laeufe = bestRuns(save, topicId, EINTRAEGE);
  const rekord = personalBest(save, topicId);

  return (
    <section className="platte bg-stein/70 p-5 ring-1 ring-messing/20">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl tracking-[0.04em]">{titel}</h2>
        <span className="text-sm text-pergament-matt">
          {laeufe.length === 0
            ? "Noch nicht gespielt"
            : `${runden(roundsPlayed(save, topicId))} · Rekord ${rekord}`}
        </span>
      </div>

      {laeufe.length > 0 && (
        <ol className="space-y-1.5">
          {laeufe.map((lauf, platz) => {
            const istRekord = platz === 0;
            return (
              <li
                key={`${lauf.at}-${platz}`}
                className={[
                  "platte-klein flex items-baseline gap-3 px-3 py-2 text-sm",
                  istRekord ? "bg-messing/15 ring-1 ring-messing/40" : "bg-nacht-tief/60",
                ].join(" ")}
              >
                <span className="font-display w-6 shrink-0 text-pergament-matt">{platz + 1}</span>
                <span className="font-display flex-1 text-base text-messing">
                  {lauf.points} <span className="text-pergament-matt">von {lauf.total}</span>
                </span>
                <span className="text-pergament-matt">{datum(lauf.at)}</span>
                {istRekord && (
                  <span className="font-display shrink-0 text-xs tracking-[0.16em] text-messing">
                    ★ REKORD
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** Kurzes deutsches Datum; ein unlesbarer Zeitstempel bleibt als Rohwert. */
function datum(iso: string): string {
  const zeitpunkt = new Date(iso);
  if (Number.isNaN(zeitpunkt.getTime())) return iso;
  return zeitpunkt.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}
