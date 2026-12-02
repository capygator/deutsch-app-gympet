/**
 * Zeichenvarianten der Ausrüstung.
 *
 * Jedes Item im Katalog nennt ein `look`; hier steht, wie es aussieht. Der
 * Avatar selbst bleibt dadurch kurz, und ein neues Fundstück braucht nur einen
 * Eintrag in der passenden Tabelle.
 *
 * Koordinaten beziehen sich auf das viewBox "0 0 120 170" von HeroAvatar:
 * Kopf bei (60, 33) mit Radius 17, Rumpf von y 54 bis 102.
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

export const HELM_LOOKS: Readonly<Record<string, Zeichner>> = {
  kappe: (accent) => (
    <g>
      <path d="M41 34 Q60 10 79 34 L79 40 L41 40 Z" fill={LEDER} stroke={LEDER_DUNKEL} strokeWidth="2.5" />
      <path d="M41 38 H79" stroke={accent} strokeWidth="3" />
    </g>
  ),

  kapuze: (accent) => (
    <g>
      <path d="M37 44 Q35 12 60 12 Q85 12 83 44 L83 52 Q60 44 37 52 Z" fill={STOFF} stroke="#2a2140" strokeWidth="2.5" />
      <path d="M46 26 Q60 18 74 26 Q60 24 46 26 Z" fill={accent} opacity="0.9" />
      <circle cx="60" cy="33" r="13" fill="none" />
    </g>
  ),

  eisen: (accent) => (
    <g>
      <path d="M42 36 Q60 8 78 36 L78 42 L42 42 Z" fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="2.5" />
      <rect x="57" y="30" width="6" height="22" rx="2" fill={STAHL} stroke={STAHL_DUNKEL} strokeWidth="2" />
      <path d="M42 40 H78" stroke={accent} strokeWidth="3" />
    </g>
  ),

  feder: (accent) => (
    <g>
      <path d="M41 36 Q60 14 79 36 L79 41 L41 41 Z" fill={LEDER} stroke={LEDER_DUNKEL} strokeWidth="2.5" />
      <path d="M41 39 H79" stroke={accent} strokeWidth="3" />
      <path d="M74 26 Q86 8 94 12 Q84 18 79 32 Z" fill={accent} stroke={LEDER_DUNKEL} strokeWidth="1.5" />
    </g>
  ),

  hoerner: (accent) => (
    <g>
      <path d="M42 36 Q60 10 78 36 L78 42 L42 42 Z" fill={STAHL_DUNKEL} stroke="#5c6672" strokeWidth="2.5" />
      <path d="M44 28 Q30 20 28 6 Q42 12 48 24 Z" fill="#e8e2d2" stroke="#b9b2a0" strokeWidth="1.5" />
      <path d="M76 28 Q90 20 92 6 Q78 12 72 24 Z" fill="#e8e2d2" stroke="#b9b2a0" strokeWidth="1.5" />
      <path d="M42 40 H78" stroke={accent} strokeWidth="3" />
    </g>
  ),

  drache: (accent) => (
    <g>
      <path d="M42 36 Q60 8 78 36 L78 42 L42 42 Z" fill="#45101a" stroke="#2b0a10" strokeWidth="2.5" />
      <path d="M60 4 L66 18 L60 16 L54 18 Z" fill={accent} />
      <path d="M48 16 L52 26 L45 24 Z" fill={accent} opacity="0.85" />
      <path d="M72 16 L68 26 L75 24 Z" fill={accent} opacity="0.85" />
      <path d="M42 40 H78" stroke={accent} strokeWidth="3.5" />
      <circle cx="54" cy="34" r="2.4" fill={accent} />
      <circle cx="66" cy="34" r="2.4" fill={accent} />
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
