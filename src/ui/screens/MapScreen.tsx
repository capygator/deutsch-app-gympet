/**
 * Die Karte der Heldenreise: sieben Regionen in fester Reihenfolge.
 *
 * Eine Region ist spielbar, wenn sie freigeschaltet ist UND Aufgaben hat.
 * Beides wird getrennt angezeigt, damit klar ist, woran es liegt.
 */

import { Link } from "react-router-dom";
import { exercisesForTopic } from "@/content/bank";
import { TOPICS_IN_ORDER } from "@/content/topics";
import { masteryProgress } from "@/progress/mastery";
import { useGame } from "@/progress/gameContext";
import { HeroRail } from "@/ui/components/HeroRail";

export function MapScreen() {
  const { save } = useGame();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row lg:p-8">
      <HeroRail />

      <main className="min-w-0 flex-1">
        <h1 className="font-display text-4xl tracking-[0.06em] sm:text-5xl">HELDENREISE</h1>
        <p className="mt-1 mb-6 text-pergament-matt">
          Sieben Regionen. Jede Region schaltet die nächste frei.
        </p>

        <ol className="space-y-3">
          {TOPICS_IN_ORDER.map((topic) => {
            const region = save.regions[topic.id];
            const count = exercisesForTopic(topic.id).length;
            const playable = region.unlocked && count > 0;
            const progress = masteryProgress(save.mastery, topic.skillTags);

            return (
              <li key={topic.id}>
                <RegionCard
                  order={topic.order}
                  title={topic.title}
                  subtitle={topic.subtitle}
                  progress={progress}
                  playable={playable}
                  status={
                    !region.unlocked
                      ? "Noch verschlossen"
                      : count === 0
                        ? "Aufgaben folgen"
                        : region.bossCleared
                          ? "Boss besiegt"
                          : `${count} Aufgaben`
                  }
                  to={playable ? `/quest/${topic.id}` : undefined}
                />
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}

type RegionCardProps = {
  order: number;
  title: string;
  subtitle: string;
  progress: number;
  playable: boolean;
  status: string;
  to?: string | undefined;
};

function RegionCard({ order, title, subtitle, progress, playable, status, to }: RegionCardProps) {
  const body = (
    <div
      className={[
        "platte flex items-center gap-5 bg-stein/70 p-5 ring-1 transition",
        playable
          ? "ring-messing/25 hover:-translate-y-0.5 hover:bg-stein hover:ring-messing/60"
          : "opacity-55 ring-transparent",
      ].join(" ")}
    >
      <span
        className="hexagon grid h-14 w-12 shrink-0 place-items-center bg-nacht-tief"
        aria-hidden="true"
      >
        <span className="font-display text-xl text-messing">{order}</span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="font-display block text-xl tracking-[0.04em]">{title}</span>
        <span className="block truncate text-sm text-pergament-matt">{subtitle}</span>
      </span>

      <span className="shrink-0 text-right">
        <span className="font-display block text-sm tracking-[0.12em] text-messing">
          {Math.round(progress * 100)}% beherrscht
        </span>
        <span className="block text-xs text-pergament-matt">{status}</span>
      </span>
    </div>
  );

  return to ? (
    <Link to={to} className="block">
      {body}
    </Link>
  ) : (
    <div aria-disabled="true">{body}</div>
  );
}
