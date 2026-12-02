/**
 * Klänge des Spiels.
 *
 * Erzeugt statt geladen: Die Töne entstehen in der Web Audio API aus ein paar
 * Sinus- und Rechteckschwingungen. Damit bleibt die App offline lauffähig, das
 * Bündel wächst nicht um Audiodateien, und es gibt keine Lizenzfragen.
 *
 * Bewusst leise und kurz. Ein Lernspiel, das bei jeder Antwort jubelt, nervt
 * nach zehn Minuten - und wird dann stummgeschaltet und bleibt es.
 */

export type Klang = "richtig" | "falsch" | "levelup" | "truhe";

export type Ton = {
  /** Frequenz in Hertz. */
  hz: number;
  /** Dauer in Millisekunden. */
  ms: number;
  /** Schwingungsform. Ausgeschrieben statt OscillatorType, damit die erlaubten Werte hier stehen. */
  form?: "sine" | "square" | "triangle" | "sawtooth";
};

/** Tonfolge je Klang. Nacheinander abgespielt. */
export const KLAENGE: Readonly<Record<Klang, readonly Ton[]>> = {
  // Aufwärts: die Quarte klingt nach "stimmt".
  richtig: [
    { hz: 660, ms: 70 },
    { hz: 880, ms: 110 },
  ],
  // Abwärts und rau: unmissverständlich daneben, aber nicht hart.
  falsch: [
    { hz: 200, ms: 90, form: "square" },
    { hz: 150, ms: 150, form: "square" },
  ],
  levelup: [
    { hz: 523, ms: 90 },
    { hz: 659, ms: 90 },
    { hz: 784, ms: 200 },
  ],
  truhe: [
    { hz: 1047, ms: 60 },
    { hz: 1319, ms: 220 },
  ],
};

/** Grundlautstärke. Niedrig gehalten; lauter wird es nie. */
const LAUTSTAERKE = 0.06;

let kontext: AudioContext | null = null;

/**
 * Audiokontext, beim ersten Ton angelegt.
 *
 * Browser erlauben Audio erst nach einer Nutzergeste - hier ist das immer ein
 * Klick oder Tastendruck, also unkritisch. In Umgebungen ohne Web Audio
 * (etwa jsdom im Test) bleibt alles still, statt zu werfen.
 */
function holeKontext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  kontext ??= new Ctor();
  return kontext;
}

/**
 * Spielt einen Klang. Ob überhaupt getönt wird, entscheidet nicht dieses
 * Modul, sondern `useKlang` am Spielstand - so gibt es keinen zweiten Schalter
 * neben `save.settings.sound`, der damit auseinanderlaufen könnte.
 */
export function playKlang(name: Klang): void {
  const ctx = holeKontext();
  if (!ctx) return;

  // Browser legen den Kontext suspendiert an, wenn er vor der ersten Geste
  // entsteht. Ohne das Aufwecken laufen die Töne ins Leere, und zwar lautlos:
  // start() gelingt auch dann.
  if (ctx.state === "suspended") void ctx.resume();

  let start = ctx.currentTime;

  for (const ton of KLAENGE[name]) {
    const dauer = ton.ms / 1000;
    const oszillator = ctx.createOscillator();
    const huellkurve = ctx.createGain();

    oszillator.type = ton.form ?? "sine";
    oszillator.frequency.value = ton.hz;

    // Kurzes Ein- und Ausblenden, sonst knackt es an den Rändern.
    huellkurve.gain.setValueAtTime(0, start);
    huellkurve.gain.linearRampToValueAtTime(LAUTSTAERKE, start + 0.01);
    huellkurve.gain.linearRampToValueAtTime(0, start + dauer);

    oszillator.connect(huellkurve);
    huellkurve.connect(ctx.destination);
    oszillator.start(start);
    oszillator.stop(start + dauer);

    start += dauer;
  }
}
