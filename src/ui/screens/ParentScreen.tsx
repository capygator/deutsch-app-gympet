/**
 * Elternansicht.
 *
 * Liest den Spielstand und schreibt nichts – außer der PIN und, auf
 * ausdrückliche Bestätigung, dem Zurücksetzen und dem Import.
 *
 * Die PIN ist eine Bremsschwelle, keine Sicherheitsmaßnahme: Der Spielstand
 * liegt unverschlüsselt im Browser. Sie hält einen 12-Jährigen davon ab, mal
 * eben den Fortschritt zu löschen, mehr soll sie nicht.
 */

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { TOPICS_IN_ORDER } from "@/content/topics";
import { checkParentPin, hasParentPin } from "@/progress/actions";
import { useGame } from "@/progress/gameContext";
import { roundsPlayed, totalPoints } from "@/progress/leaderboard";
import {
  activeDays,
  dailyActivity,
  topicSummary,
  totalLearningMs,
  weakSpots,
} from "@/progress/parentReport";
import type { DayActivity } from "@/progress/parentReport";

/** Tage im Aktivitätsdiagramm. */
const ZEITRAUM = 14;

export function ParentScreen() {
  const [offen, setOffen] = useState(false);

  if (!offen) {
    return <Schloss onOpen={() => setOffen(true)} />;
  }

  return <Bericht />;
}

// ------------------------------------------------------------------ Schloss

function Schloss({ onOpen }: { onOpen: () => void }) {
  const { save, setPin } = useGame();
  const [eingabe, setEingabe] = useState("");
  const [fehler, setFehler] = useState(false);

  const gesetzt = hasParentPin(save);
  const gueltig = /^\d{4}$/.test(eingabe);

  const absenden = (event: FormEvent) => {
    event.preventDefault();
    if (!gueltig) return;

    if (!gesetzt) {
      setPin(eingabe);
      onOpen();
      return;
    }

    if (checkParentPin(save, eingabe)) {
      onOpen();
    } else {
      setFehler(true);
      setEingabe("");
    }
  };

  return (
    <div className="mx-auto max-w-md p-5 lg:p-8">
      <Link
        to="/"
        className="font-display text-xs tracking-[0.18em] text-pergament-matt hover:text-messing"
      >
        ◀ ZUR KARTE
      </Link>
      <h1 className="font-display text-4xl tracking-[0.06em]">ELTERNANSICHT</h1>

      <form onSubmit={absenden} className="platte mt-6 bg-stein/70 p-6 ring-1 ring-messing/20">
        <p className="text-pergament-matt">
          {gesetzt
            ? "Gib die vierstellige PIN ein."
            : "Lege eine vierstellige PIN fest. Sie hält Kinderhände vom Zurücksetzen ab – ein Passwort ersetzt sie nicht."}
        </p>

        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={eingabe}
          maxLength={4}
          onChange={(event) => {
            setEingabe(event.target.value.replace(/\D/g, ""));
            setFehler(false);
          }}
          aria-label={gesetzt ? "PIN" : "Neue PIN"}
          className="platte-klein mt-4 w-full bg-nacht-tief/70 px-4 py-3 text-center font-display text-2xl tracking-[0.5em] outline-none"
        />

        {fehler && (
          <p className="mt-3 text-sm text-daneben" role="status">
            Falsche PIN.
          </p>
        )}

        <button
          type="submit"
          disabled={!gueltig}
          className="platte-klein mt-5 w-full bg-messing px-5 py-3 font-display tracking-[0.14em] text-nacht transition hover:bg-messing-glut disabled:cursor-not-allowed disabled:bg-stein-hell disabled:text-pergament-matt"
        >
          {gesetzt ? "ÖFFNEN" : "PIN FESTLEGEN"}
        </button>
      </form>
    </div>
  );
}

// ------------------------------------------------------------------ Bericht

function Bericht() {
  const { save, resetProgress, exportJson, importJson } = useGame();

  const tage = dailyActivity(save, ZEITRAUM);
  const schwach = weakSpots(save);
  const themen = TOPICS_IN_ORDER.map((topic) => topicSummary(save, topic.id));

  return (
    <div className="mx-auto max-w-4xl p-5 lg:p-8">
      <Link
        to="/"
        className="font-display text-xs tracking-[0.18em] text-pergament-matt hover:text-messing"
      >
        ◀ ZUR KARTE
      </Link>
      <h1 className="font-display text-4xl tracking-[0.06em] sm:text-5xl">ELTERNANSICHT</h1>
      <p className="mt-1 text-pergament-matt">Lernstand von {save.hero.name}</p>

      <div className="mt-5 flex flex-wrap gap-3">
        <Kennzahl wert={`${minuten(totalLearningMs(save))}`} einheit="Minuten an Aufgaben" />
        <Kennzahl wert={`${save.history.length}`} einheit="Aufgaben gelöst" />
        <Kennzahl wert={`${activeDays(save)}`} einheit={activeDays(save) === 1 ? "Übungstag" : "Übungstage"} />
        <Kennzahl wert={`${roundsPlayed(save)}`} einheit={roundsPlayed(save) === 1 ? "Runde" : "Runden"} />
        <Kennzahl wert={`${totalPoints(save)}`} einheit="Punkte" />
      </div>

      <Abschnitt titel="LETZTE 14 TAGE">
        <Balken tage={tage} />
        <p className="mt-3 text-xs text-pergament-matt">
          Gemessen wird die Zeit an der Aufgabe, vom Erscheinen bis zum Prüfen. Pausen und
          Nachdenken mit abgewandtem Blick zählen nicht mit – die Zahl ist eher eine Untergrenze.
        </p>
      </Abschnitt>

      <Abschnitt titel="FEHLERSCHWERPUNKTE">
        {schwach.length === 0 ? (
          <p className="text-pergament-matt">
            {save.history.length < 20
              ? "Noch zu wenig Daten. Ein Lernziel erscheint hier erst nach mindestens fünf Versuchen – ein einzelner Ausrutscher ist kein Schwerpunkt."
              : "Nichts Auffälliges. Hier erscheint ein Lernziel erst ab einem Viertel Fehlern bei mindestens fünf Versuchen."}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {schwach.map((spot) => (
              <li
                key={spot.tag}
                className="platte-klein flex items-center gap-3 bg-nacht-tief/60 px-3 py-2 text-sm"
              >
                <span className="flex-1">{spot.label}</span>
                <span className="h-2 w-28 shrink-0 bg-stein-hell" aria-hidden="true">
                  <span
                    className="block h-full bg-daneben"
                    style={{ width: `${Math.round(spot.errorRate * 100)}%` }}
                  />
                </span>
                <span className="w-28 shrink-0 text-right text-pergament-matt">
                  {Math.round(spot.errorRate * 100)}% Fehler · {spot.seen} Versuche
                </span>
              </li>
            ))}
          </ul>
        )}
      </Abschnitt>

      <Abschnitt titel="THEMEN">
        <ul className="space-y-1.5">
          {themen.map((thema) => (
            <li
              key={thema.topicId}
              className="platte-klein flex flex-wrap items-baseline gap-x-3 gap-y-1 bg-nacht-tief/60 px-3 py-2 text-sm"
            >
              <span className="min-w-40 flex-1 font-semibold">
                {thema.title}
                {thema.bossCleared && <span className="ml-2 text-messing">★</span>}
              </span>
              <span className="text-pergament-matt">
                {thema.answers === 0
                  ? "noch nicht geübt"
                  : `${thema.answers} Aufgaben · ${Math.round(thema.accuracy * 100)}% richtig`}
              </span>
              <span className="font-display w-32 text-right text-messing">
                {Math.round(thema.progress * 100)}% beherrscht
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-pergament-matt">
          „Beherrscht“ misst den Boxenstand der Wiedervorlage über <strong>alle</strong>{" "}
          Lernziele eines Themas. Der Wert bleibt also niedrig, solange erst ein Teil davon drankam – 100 Prozent
          heißt: jedes Lernziel des Themas saß mehrfach sicher. „Richtig“ ist dagegen nur die
          Trefferquote über die bisherigen Antworten.
        </p>
      </Abschnitt>

      <Abschnitt titel="SPIELSTAND">
        <Werkzeuge onExport={exportJson} onImport={importJson} onReset={resetProgress} />
      </Abschnitt>
    </div>
  );
}

function minuten(ms: number): number {
  return Math.round(ms / 60000);
}

function Kennzahl({ wert, einheit }: { wert: string; einheit: string }) {
  return (
    <p className="platte-klein bg-stein/70 px-4 py-3">
      <span className="font-display text-2xl text-messing">{wert}</span>{" "}
      <span className="text-sm text-pergament-matt">{einheit}</span>
    </p>
  );
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="platte mt-6 bg-stein/70 p-5 ring-1 ring-messing/20">
      <h2 className="font-display mb-3 text-sm tracking-[0.18em] text-pergament-matt">{titel}</h2>
      {children}
    </section>
  );
}

function Balken({ tage }: { tage: DayActivity[] }) {
  const hoechst = Math.max(1, ...tage.map((tag) => tag.answers));

  return (
    <ul className="flex items-end gap-1.5" aria-label="Aufgaben je Tag">
      {tage.map((tag) => (
        <li key={tag.day} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[10px] text-pergament-matt">{tag.answers || ""}</span>
          <span
            className="w-full bg-messing"
            style={{ height: `${Math.max(2, (tag.answers / hoechst) * 80)}px` }}
            title={`${tag.day}: ${tag.answers} Aufgaben, ${minuten(tag.ms)} Minuten`}
          />
          <span className="text-[10px] text-pergament-matt">{tag.day.slice(8)}</span>
        </li>
      ))}
    </ul>
  );
}

function Werkzeuge({
  onExport,
  onImport,
  onReset,
}: {
  onExport: () => string;
  onImport: (text: string) => string;
  onReset: () => void;
}) {
  const [meldung, setMeldung] = useState<string | null>(null);
  const [fragt, setFragt] = useState(false);

  const sichern = () => {
    const blob = new Blob([onExport()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anker = document.createElement("a");
    anker.href = url;
    anker.download = `heldenreise-spielstand-${new Date().toISOString().slice(0, 10)}.json`;
    anker.click();
    URL.revokeObjectURL(url);
    setMeldung("Spielstand als Datei gesichert.");
  };

  const laden = async (datei: File) => {
    const text = await datei.text();
    const ergebnis = onImport(text);
    setMeldung(
      ergebnis === "fresh"
        ? "Die Datei war nicht lesbar – es wurde neu angefangen."
        : ergebnis === "repaired"
          ? "Spielstand geladen, einzelne Felder mussten ergänzt werden."
          : "Spielstand geladen."
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={sichern}
          className="platte-klein bg-nacht-tief/70 px-4 py-2 font-display text-sm tracking-[0.14em] text-pergament transition hover:bg-stein-hell"
        >
          SICHERN
        </button>

        <label className="platte-klein cursor-pointer bg-nacht-tief/70 px-4 py-2 font-display text-sm tracking-[0.14em] text-pergament transition hover:bg-stein-hell">
          LADEN
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const datei = event.target.files?.[0];
              if (datei) void laden(datei);
              event.target.value = "";
            }}
          />
        </label>
      </div>

      <p className="text-xs text-pergament-matt">
        Der Spielstand liegt nur in diesem Browser. „Sichern“ legt eine Datei an – das ist die
        einzige Sicherung, die es gibt, und der einzige Weg auf einen anderen Rechner.
      </p>

      {meldung && (
        <p className="platte-klein bg-nacht-tief/60 px-3 py-2 text-sm" role="status">
          {meldung}
        </p>
      )}

      {fragt ? (
        <div className="platte-klein bg-daneben/15 p-4 ring-1 ring-daneben/50">
          <p className="font-display text-sm tracking-[0.18em] text-daneben">WIRKLICH VON VORN?</p>
          <p className="mt-2 text-sm">
            Level, Punkte, Bestenliste, alle Fundstücke und der Lernstand werden gelöscht. Das
            lässt sich nicht rückgängig machen – sichere vorher, wenn du magst.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onReset();
                setFragt(false);
                setMeldung("Spiel zurückgesetzt.");
              }}
              className="platte-klein bg-daneben px-4 py-2 font-display text-sm tracking-[0.14em] text-nacht transition hover:bg-daneben/80"
            >
              JA, ALLES LÖSCHEN
            </button>
            <button
              type="button"
              onClick={() => setFragt(false)}
              className="platte-klein bg-nacht-tief/70 px-4 py-2 font-display text-sm tracking-[0.14em] text-pergament transition hover:bg-stein-hell"
            >
              ABBRECHEN
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFragt(true)}
          className="font-display text-xs tracking-[0.16em] text-pergament-matt underline-offset-4 hover:text-daneben hover:underline"
        >
          SPIEL ZURÜCKSETZEN
        </button>
      )}
    </div>
  );
}
