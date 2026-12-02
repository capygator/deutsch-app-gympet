/**
 * Tastatur für die Overlays.
 *
 * Ohne das sind Levelaufstieg und Tagesbelohnung eine Sackgasse: Der Fokus
 * bleibt beim Öffnen draußen, und weil die Aufgabenscreens ihr Enter bei
 * offenem Dialog bewusst abgeben, tut dann gar nichts mehr etwas. Wer die App
 * mit der Tastatur spielt - und genau dafür ist die Enter-Bestätigung da -,
 * steht vor einer Wand.
 *
 * Also: Beim Öffnen wandert der Fokus auf den Weiter-Knopf, und Escape
 * schließt.
 */

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export function useDialogTastatur(
  offen: boolean,
  onClose: () => void
): RefObject<HTMLButtonElement | null> {
  const knopf = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!offen) return;

    knopf.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [offen, onClose]);

  return knopf;
}
