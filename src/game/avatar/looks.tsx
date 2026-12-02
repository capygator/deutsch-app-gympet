/**
 * Zeichenvarianten der Ausrüstung.
 *
 * Jedes Item im Katalog nennt ein `look`; hier steht, wie es aussieht. Der
 * Avatar selbst bleibt dadurch kurz, und ein neues Fundstück braucht nur einen
 * Eintrag in der passenden Tabelle.
 *
 * Koordinaten beziehen sich auf das viewBox "0 0 120 170" von HeroAvatar:
 * Kopf bei (60, 33) mit Radius 17, Rumpf von y 54 bis 102. Nichts darf den
 * Rand berühren - was über y=0 hinausragt, wird abgeschnitten.
 */

import type { ReactElement } from "react";

type Zeichner = (accent: string) => ReactElement;

const LEDER = "#8b5e34";
const LEDER_DUNKEL = "#5f3f22";
const STAHL = "#c6ced9";
const STAHL_DUNKEL = "#8995a6";
const HOLZ = "#b07a40";
const HOLZ_DUNKEL = "#7d5325";
const STOFF = "#3b3269";

// ---------------------------------------------------------------- Helme

/**
 * Unterkante aller Helme.
 *
 * Die Augen sitzen bei y 30 bis 34. Ein Helm, der tiefer als HELM_RAND reicht,
 * läuft quer übers Gesicht und sieht aus, als rutsche er herunter. Nur der
 * Nasenschutz des Eisenhelms darf tiefer - der gehört zwischen die Augen.
 */
const HELM_RAND = 26;

/** Helmkuppel bis zur Unterkante. `apex` ist der höchste Punkt der Wölbung. */
function kuppel(apex: number): string {
  const rand = HELM_RAND - 4;
  return `M42 ${rand} Q60 ${apex} 78 ${rand} L78 ${HELM_RAND} L42 ${HELM_RAND} Z`;
}

/** Zierband knapp über der Unterkante. */
function band(): string {
  return `M42 ${HELM_RAND - 2} H78`;
}

export const HELM_LOOKS: Readonly<Record<string, Zeichner>> = {
  kappe: (accent) => (
    <g>
      <path d={kuppel(2)} fill={LEDER} stroke={LEDER_DUNKEL} strokeWidth="2.5" />
      <path d={band()} stroke={accent} strokeWidth="3" />
    </g>
  ),

  /**
   * Die Kapuze umrahmt das Gesicht, statt es zu verdecken: Die Gesichtsöffnung
   * ist mit fillRule "evenodd" aus der Fläche ausgespart.
   */
  kapuze: (accent) => (
    <g>
      <path
        d="M34 46 Q32 8 60 8 Q88 8 86 46 L86 54 Q60 46 34 54 Z M46 28 Q46 18 60 18 Q74 18 74 28 L74 44 Q60 50 46 44 Z"
        fillRule="evenodd"
        fill={STOFF}
        stroke="#2a2140"
        strokeWidth="2.5"
      />
      <path d="M46 24 Q60 14 74 24 Q60 20 46 24 Z" fill={accent} opacity="0.9" />
    </g>
  ),

  eisen: (accent) => (
    <g>
      <path d={kuppel(0)} fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="2.5" />
      {/* Nasenschutz: darf tiefer, weil er zwischen den Augen liegt. */}
      <rect x="57" y={HELM_RAND - 4} width="6" height="16" rx="2" fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="2" />
      <path d={band()} stroke={accent} strokeWidth="3" />
    </g>
  ),

  feder: (accent) => (
    <g>
      <path d={kuppel(4)} fill={LEDER} stroke={LEDER_DUNKEL} strokeWidth="2.5" />
      <path d={band()} stroke={accent} strokeWidth="3" />
      <path d="M72 18 Q86 3 94 7 Q84 12 77 22 Z" fill={accent} stroke={LEDER_DUNKEL} strokeWidth="1.5" />
    </g>
  ),

  hoerner: (accent) => (
    <g>
      <path d={kuppel(2)} fill={STAHL_DUNKEL} stroke="#5c6672" strokeWidth="2.5" />
      <path d="M44 20 Q28 16 26 3 Q40 7 48 16 Z" fill="#e8e2d2" stroke="#b9b2a0" strokeWidth="1.5" />
      <path d="M76 20 Q92 16 94 3 Q80 7 72 16 Z" fill="#e8e2d2" stroke="#b9b2a0" strokeWidth="1.5" />
      <path d={band()} stroke={accent} strokeWidth="3" />
    </g>
  ),

  drache: (accent) => (
    <g>
      <path d={kuppel(0)} fill="#45101a" stroke="#2b0a10" strokeWidth="2.5" />
      <path d="M60 1 L67 13 L60 11 L53 13 Z" fill={accent} />
      <path d="M48 9 L52 20 L45 17 Z" fill={accent} opacity="0.85" />
      <path d="M72 9 L68 20 L75 17 Z" fill={accent} opacity="0.85" />
      <path d={band()} stroke={accent} strokeWidth="3.5" />
    </g>
  ),
};

// --------------------------------------------------------------- Waffen
// Werden in einer um 14 Grad gedrehten Gruppe an der rechten Hand gezeichnet.

export const WAFFE_LOOKS: Readonly<Record<string, Zeichner>> = {
  holz: () => (
    <g>
      <rect x="92" y="54" width="8" height="46" rx="2" fill={HOLZ} stroke={HOLZ_DUNKEL} strokeWidth="1.8" />
      <rect x="86" y="100" width="20" height="6" rx="2" fill={LEDER_DUNKEL} />
      <rect x="94" y="106" width="4" height="12" rx="2" fill={LEDER_DUNKEL} />
    </g>
  ),

  kurzschwert: () => (
    <g>
      <path d="M96 62 L101 70 L101 100 L91 100 L91 70 Z" fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="1.8" />
      <rect x="85" y="100" width="22" height="6" rx="2" fill={STAHL_DUNKEL} />
      <rect x="93" y="106" width="6" height="13" rx="3" fill={LEDER_DUNKEL} />
    </g>
  ),

  axt: (accent) => (
    <g>
      <rect x="93" y="58" width="6" height="60" rx="2" fill={HOLZ} stroke={HOLZ_DUNKEL} strokeWidth="1.6" />
      <path d="M93 60 Q76 66 80 84 Q90 80 93 80 Z" fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="2" />
      <path d="M99 60 Q116 66 112 84 Q102 80 99 80 Z" fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="2" />
      <rect x="91" y="80" width="10" height="4" fill={accent} />
    </g>
  ),

  bogen: (accent) => (
    <g>
      <path d="M100 54 Q78 86 100 118" fill="none" stroke={HOLZ} strokeWidth="6" strokeLinecap="round" />
      <path d="M100 54 Q78 86 100 118" fill="none" stroke={HOLZ_DUNKEL} strokeWidth="2" strokeLinecap="round" />
      <path d="M100 54 L100 118" stroke="#e8e2d2" strokeWidth="1.6" />
      <circle cx="88" cy="86" r="3" fill={accent} />
    </g>
  ),

  flamme: (accent) => (
    <g>
      <path d="M96 50 Q104 62 102 100 L90 100 Q88 62 96 50 Z" fill="#ff7a59" stroke="#c2410c" strokeWidth="1.8" />
      <path d="M96 56 Q100 70 99 96 L93 96 Q92 70 96 56 Z" fill="#ffd166" opacity="0.9" />
      <rect x="84" y="100" width="24" height="6" rx="2" fill="#7c2d12" />
      <rect x="93" y="106" width="6" height="13" rx="3" fill={accent} />
    </g>
  ),

  rune: (accent) => (
    <g>
      <path d="M96 46 L103 58 L103 100 L89 100 L89 58 Z" fill="#dbeafe" stroke={accent} strokeWidth="2" />
      <path d="M96 60 V94" stroke={accent} strokeWidth="2" />
      <path d="M92 68 H100 M92 78 H100 M92 88 H100" stroke={accent} strokeWidth="1.6" />
      <rect x="83" y="100" width="26" height="7" rx="2" fill={accent} />
      <rect x="93" y="107" width="6" height="14" rx="3" fill="#1e293b" />
    </g>
  ),
};

// -------------------------------------------------------------- Umhänge
// Werden hinter dem Körper gezeichnet, bevor der Rumpf kommt.

export const UMHANG_LOOKS: Readonly<Record<string, Zeichner>> = {
  schlicht: (accent) => (
    <path d="M38 58 L82 58 L94 150 L60 138 L26 150 Z" fill={accent} opacity="0.85" />
  ),

  zackig: (accent) => (
    <g>
      <path d="M38 58 L82 58 L94 142 L84 132 L74 146 L60 132 L46 146 L36 132 L26 142 Z" fill={accent} opacity="0.85" />
      <path d="M38 58 L82 58 L84 70 L36 70 Z" fill="#1f2937" opacity="0.45" />
    </g>
  ),

  sterne: (accent) => (
    <g>
      <path d="M38 58 L82 58 L94 150 L60 138 L26 150 Z" fill="#1e1b4b" />
      <path d="M38 58 L82 58 L94 150 L60 138 L26 150 Z" fill={accent} opacity="0.35" />
      {[
        [44, 78],
        [72, 88],
        [54, 104],
        [80, 118],
        [38, 126],
        [64, 134],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#fef9c3" />
      ))}
    </g>
  ),

  federn: (accent) => (
    <g>
      <path d="M38 58 L82 58 L94 140 Q82 150 72 140 Q60 150 48 140 Q38 150 26 140 Z" fill={accent} opacity="0.85" />
      <path d="M48 74 Q60 84 72 74" fill="none" stroke="#1f2937" strokeWidth="1.6" opacity="0.5" />
      <path d="M44 96 Q60 108 76 96" fill="none" stroke="#1f2937" strokeWidth="1.6" opacity="0.5" />
      <path d="M40 118 Q60 130 80 118" fill="none" stroke="#1f2937" strokeWidth="1.6" opacity="0.5" />
    </g>
  ),

  phoenix: (accent) => (
    <g>
      <path d="M38 58 L82 58 L98 146 L60 134 L22 146 Z" fill="#b91c1c" />
      <path d="M38 58 L82 58 L94 134 L60 124 L26 134 Z" fill="#f97316" opacity="0.9" />
      <path d="M44 62 L76 62 L86 118 L60 110 L34 118 Z" fill="#fbbf24" opacity="0.85" />
      <path d="M60 64 L66 96 L60 112 L54 96 Z" fill={accent} opacity="0.9" />
    </g>
  ),

  schatten: (accent) => (
    <g>
      <path d="M36 58 L84 58 L96 150 L60 136 L24 150 Z" fill="#0b0a16" />
      <path d="M36 58 L84 58 L96 150 L60 136 L24 150 Z" fill="none" stroke={accent} strokeWidth="2" opacity="0.9" />
      <path d="M48 70 L60 120 L72 70" fill="none" stroke={accent} strokeWidth="1.4" opacity="0.5" />
    </g>
  ),
};
