/**
 * Der Held als geschichtete SVG-Grafik.
 *
 * Reihenfolge der Ebenen: Umhang, Körper, Rüstung, Helm, Waffe. Jede
 * Ausrüstungsstufe ist reine Daten (ARMOR_LOOKS) - neue Stufen brauchen
 * keinen neuen Zeichencode.
 */

import { PALETTES, itemById } from "@/game/items";
import type { PaletteId, Slot } from "@/game/items";

type ArmorLook = {
  plate: string;
  trim: string;
  detail: "glatt" | "ringe" | "platten" | "spitzen" | "glanz";
};

const ARMOR_LOOKS: Readonly<Record<number, ArmorLook>> = {
  1: { plate: "#cbb994", trim: "#9c8c69", detail: "glatt" },
  2: { plate: "#8b5e34", trim: "#5f3f22", detail: "glatt" },
  3: { plate: "#9aa4b2", trim: "#6b7483", detail: "ringe" },
  4: { plate: "#c6ced9", trim: "#8995a6", detail: "platten" },
  5: { plate: "#7a2230", trim: "#45101a", detail: "spitzen" },
  6: { plate: "#dff3ff", trim: "#8fd0ef", detail: "glanz" },
};

const SKIN = "#e8c49a";
const SKIN_SHADOW = "#c89d74";
const CLOTH = "#3b3269";

export type HeroAvatarProps = {
  equipped: Record<Slot, string | null>;
  palette: PaletteId;
  /** Größe in Pixeln; die Grafik skaliert verlustfrei. */
  size?: number;
  className?: string;
};

export function HeroAvatar({ equipped, palette, size = 180, className }: HeroAvatarProps) {
  const accent = PALETTES.find((entry) => entry.id === palette)?.accent ?? "#6366f1";

  const armorItem = equipped.ruestung ? itemById(equipped.ruestung) : undefined;
  const armor = ARMOR_LOOKS[armorItem?.armorTier ?? 0];
  const hasHelmet = equipped.helm !== null;
  const hasWeapon = equipped.waffe !== null;
  const hasCape = equipped.umhang !== null;

  return (
    <svg
      viewBox="0 0 120 170"
      width={size}
      height={(size / 120) * 170}
      className={className}
      role="img"
      aria-label="Dein Held"
    >
      {hasCape && (
        <path d="M38 58 L82 58 L94 150 L60 138 L26 150 Z" fill={accent} opacity="0.85" />
      )}

      {/* Körper */}
      <rect x="46" y="100" width="12" height="44" rx="5" fill={CLOTH} />
      <rect x="62" y="100" width="12" height="44" rx="5" fill={CLOTH} />
      <rect x="44" y="142" width="16" height="9" rx="3" fill="#2a2140" />
      <rect x="60" y="142" width="16" height="9" rx="3" fill="#2a2140" />
      <rect x="30" y="60" width="12" height="40" rx="6" fill={SKIN} />
      <rect x="78" y="60" width="12" height="40" rx="6" fill={SKIN} />
      <rect x="42" y="54" width="36" height="48" rx="7" fill={CLOTH} />
      <rect x="54" y="46" width="12" height="10" fill={SKIN_SHADOW} />
      <circle cx="60" cy="33" r="17" fill={SKIN} />
      <circle cx="54" cy="32" r="2.2" fill="#2a2140" />
      <circle cx="66" cy="32" r="2.2" fill="#2a2140" />
      <path d="M55 40 Q60 43 65 40" stroke="#2a2140" strokeWidth="1.8" fill="none" strokeLinecap="round" />

      {/* Rüstung */}
      {armor && (
        <g>
          <path
            d="M42 56 L60 50 L78 56 L78 96 Q60 104 42 96 Z"
            fill={armor.plate}
            stroke={armor.trim}
            strokeWidth="2.5"
          />
          <rect x="28" y="56" width="16" height="16" rx="5" fill={armor.plate} stroke={armor.trim} strokeWidth="2" />
          <rect x="76" y="56" width="16" height="16" rx="5" fill={armor.plate} stroke={armor.trim} strokeWidth="2" />
          <path d="M60 52 L60 100" stroke={accent} strokeWidth="2.5" />

          {armor.detail === "ringe" && (
            <g fill={armor.trim}>
              {[64, 74, 84].map((y) =>
                [48, 56, 64, 72].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />)
              )}
            </g>
          )}

          {armor.detail === "platten" && (
            <g stroke={armor.trim} strokeWidth="1.6" fill="none">
              <path d="M44 68 H76" />
              <path d="M44 80 H76" />
              <path d="M44 90 H76" />
            </g>
          )}

          {armor.detail === "spitzen" && (
            <g fill={armor.trim}>
              <path d="M28 56 L22 44 L40 52 Z" />
              <path d="M92 56 L98 44 L80 52 Z" />
            </g>
          )}

          {armor.detail === "glanz" && (
            <g>
              <path d="M46 58 L54 58 L48 98 L42 94 Z" fill="#ffffff" opacity="0.45" />
              <path
                d="M42 56 L60 50 L78 56 L78 96 Q60 104 42 96 Z"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.2"
                opacity="0.8"
              />
            </g>
          )}
        </g>
      )}

      {/* Helm */}
      {hasHelmet && (
        <g>
          <path d="M41 34 Q60 10 79 34 L79 40 L41 40 Z" fill="#8b5e34" stroke="#5f3f22" strokeWidth="2.5" />
          <path d="M41 38 H79" stroke={accent} strokeWidth="3" />
        </g>
      )}

      {/* Waffe */}
      {hasWeapon && (
        <g transform="rotate(14 96 100)">
          <rect x="92" y="54" width="8" height="46" rx="2" fill="#b07a40" stroke="#7d5325" strokeWidth="1.8" />
          <rect x="86" y="100" width="20" height="6" rx="2" fill="#5f3f22" />
          <rect x="94" y="106" width="4" height="12" rx="2" fill="#5f3f22" />
        </g>
      )}
    </svg>
  );
}
