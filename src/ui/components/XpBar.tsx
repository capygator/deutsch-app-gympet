import { MAX_LEVEL } from "@/progress/xp";
import type { LevelProgress } from "@/progress/xp";

/** Levelstempel und XP-Leiste. Die Leiste füllt sich in Messing. */
export function XpBar({ progress }: { progress: LevelProgress }) {
  const percent = Math.round(progress.ratio * 100);
  const atMax = progress.level >= MAX_LEVEL;

  return (
    <div className="flex items-center gap-3">
      <div
        className="hexagon grid h-12 w-11 shrink-0 place-items-center bg-messing text-nacht"
        aria-hidden="true"
      >
        <span className="font-display text-xl leading-none">{progress.level}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <span className="font-display text-xs tracking-[0.18em] text-pergament-matt">LEVEL</span>
          <span className="font-sans text-xs text-pergament-matt">
            {atMax
              ? `${progress.xpIntoLevel} XP über Level ${MAX_LEVEL}`
              : `${progress.xpIntoLevel} / ${progress.xpForNextLevel} XP`}
          </span>
        </div>
        <div
          className="platte-klein h-3 w-full bg-nacht-tief"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Fortschritt zu Level ${Math.min(progress.level + 1, MAX_LEVEL)}`}
        >
          <div
            className="h-full bg-gradient-to-r from-messing-glut to-messing transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
