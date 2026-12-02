import { useGame } from "@/progress/gameContext";

/**
 * Der Ton-Schalter.
 *
 * Bewusst **ohne** aria-pressed: Der Name des Knopfes nennt bereits den
 * Zustand. Beides zusammen ergibt die widersprüchliche Ansage „Ton aus,
 * nicht gedrückt“. Sichtbarer Text und Vorlesetext sagen so dasselbe, und
 * der Zustand hängt an keiner Stelle allein an der Farbe.
 */
export function SoundToggle({ className = "" }: { className?: string }) {
  const { save, toggleSound } = useGame();
  const an = save.settings.sound;

  // Eine Klasse pro Zustand, nicht zwei konkurrierende bg-Utilities: Bei zwei
  // entscheidet die Reihenfolge im Stylesheet, nicht die im String.
  const zustand = an
    ? "bg-nacht-tief/60 text-pergament hover:bg-stein-hell"
    : "bg-stein-hell/60 text-pergament-matt hover:bg-stein-hell";

  return (
    <button
      type="button"
      onClick={toggleSound}
      className={[
        "platte-klein px-3 py-2 font-display text-xs tracking-[0.16em] transition",
        zustand,
        className,
      ].join(" ")}
    >
      {an ? "♪ TON AN" : "♪ TON AUS"}
    </button>
  );
}
