/**
 * Enter bestätigt die Aufgabe - aber nur dort, wo es hingehört.
 *
 * Ein globaler Enter-Griff ist schnell geschrieben und ebenso schnell zu weit:
 * Ohne die Prüfungen hier wäre Enter auf „ZUR KARTE“ oder dem Ton-Schalter
 * tot, und am Rundenende liesse sich kein Knopf mehr mit der Tastatur
 * auslösen. Links haben anders als Knöpfe nicht einmal die Leertaste als
 * Ausweg.
 *
 * Deshalb: Der Hook greift nur, solange eine Aufgabe auf dem Schirm steht, und
 * nur, wenn der Tastendruck nicht einem anderen Bedienelement gilt.
 */

import { useEffect } from "react";
import type { RefObject } from "react";

/** Was der Browser bei Enter von sich aus auslöst. */
const SELBST_BEDIENBAR = "a[href], button, input, select, textarea, [role='button'], [tabindex]";

export type EnterBestaetigung = {
  /** Das Aufgaben-Panel. Außerhalb davon mischt sich der Hook nicht ein. */
  panel: RefObject<HTMLElement | null>;
  /** Nur solange eine Aufgabe läuft. Am Rundenende gehört Enter den Knöpfen. */
  aktiv: boolean;
  /** Antwort prüfen. null, solange nichts Prüfbares dasteht. */
  pruefen: (() => void) | null;
  /** Weiter zur nächsten Aufgabe. null, solange noch nicht geprüft wurde. */
  weiter: (() => void) | null;
};

export function useEnterBestaetigung({ panel, aktiv, pruefen, weiter }: EnterBestaetigung): void {
  useEffect(() => {
    if (!aktiv) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      // Gehaltenes Enter würde sonst über die Erklärung hinwegrauschen.
      if (event.repeat) return;
      // Liegt ein Overlay obenauf, gehört Enter dessen Knopf.
      if (document.querySelector('[role="dialog"]')) return;

      const ziel = event.target instanceof Element ? event.target : null;

      // Ein Link bleibt ein Link - auch im Panel.
      if (ziel?.closest("a[href]")) return;

      // Bedienelemente außerhalb des Panels behalten ihr Enter: der
      // Ton-Schalter, „BELOHNUNG ABHOLEN“, die Kopfzeile.
      const drin = ziel !== null && panel.current?.contains(ziel) === true;
      if (!drin && ziel?.closest(SELBST_BEDIENBAR)) return;

      // Der Prüfen-Knopf selbst wird vom Browser schon geklickt.
      if (ziel?.closest("[data-enter-eigen]")) return;

      const lauf = weiter ?? pruefen;
      if (!lauf) return;

      event.preventDefault();
      lauf();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [aktiv, panel, pruefen, weiter]);
}
