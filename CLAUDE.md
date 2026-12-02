# Heldenreise – Deutsch-Lernspiel

Grammatik-Lernspiel für die 7. Klasse (deutsches Gymnasium), gebaut für einen
12-jährigen Gamer. Läuft vollständig lokal im PC-Browser: kein Backend, kein
Konto, kein LLM zur Laufzeit, keine personenbezogenen Daten.

Der Plan liegt unter `~/.claude/plans/ich-m-chte-ein-deutsch-learn-app-playful-owl.md`.

## Befehle

```bash
npm run dev      # Entwicklungsserver auf :5173
npm test         # Vitest, einmalig
npm run lint     # ESLint
npm run build    # tsc -b && vite build
npm run preview  # gebautes dist/ ausliefern
```

Vor jedem Abschluss einer Phase: `npm run lint && npm test && npm run build`.

## Architektur

Abhängigkeiten laufen nur in eine Richtung: `ui → progress → engine → content`.
`engine` und `progress` importieren nie aus `ui` – dadurch sind Grammatiklogik
und Progressionsmathematik ohne DOM testbar.

| Ordner | Inhalt |
|---|---|
| `src/content/` | Aufgabenbank (JSON), zod-Schemata, Themen- und Skill-Tag-Registry |
| `src/engine/` | Bewertung (`grade`), Auswahl (`select`), Content-Validator, Zufall |
| `src/progress/` | XP-Kurve, Leitner-Mastery, Spielstand, Persistenz, React-Context |
| `src/game/` | Item-Katalog, Avatar-SVG |
| `src/ui/` | Screens, Aufgabentypen, Komponenten |

## Regeln, die beim Arbeiten leicht verletzt werden

**Deutsche Texte brauchen echte Umlaute.** UI-Strings, Content-JSON und
Kommentare schreiben „Präposition", nicht „Praeposition". Code-Identifier
bleiben dagegen ASCII (`praeteritum3sg`, `wortart.praeposition`, Slot
`ruestung`) – die Trennung ist Absicht, nicht Inkonsistenz.

**Fachbegriffe sind verbindlich:** Akkusativ, Possessivpronomen, Adverbien,
adverbiale Bestimmungen, Vorgangspassiv, Futur I.

**Regionen öffnen sich durch eine fehlerfreie Runde.** `completeRound()` in
`src/progress/actions.ts`: 8 von 8 richtig öffnet die nächste Region. Nur
Region 1 ist von Anfang an offen. Der Boss-Kampf (Phase 2) kommt als zweiter
Weg dazu, ersetzt diese Regel aber nicht.

**Keine Freitext-Bewertung.** Alle Aufgabentypen sind automatisch auswertbar.
Umlaut-, ß- und Groß-Klein-Normalisierung ist bewusst ausgeschlossen.

**Der Content-Validator ist die Hauptabsicherung.** Jede neue Aufgabe muss
`npx vitest run src/engine/validateContent.test.ts` bestehen: eindeutige IDs,
genau eine richtige Antwort, bekannte Skill-Tags, Satzzeichen nie in der Lösung,
mindestens 30 Aufgaben pro Thema.

**TDD für `engine/` und `progress/`.** Das sind reine Funktionen; Fehler dort
kosten falsche Grammatik oder verlorenen Fortschritt. Test zuerst.

**Reducer bleiben rein.** `now` und Zufall kommen als Parameter in `actions.ts`
herein, nie aus `Date.now()` oder `Math.random()` im Reducer.

**XP sind führend, das Level wird abgeleitet.** Der Spielstand speichert kein
`level`-Feld; `heroLevel(save)` rechnet es aus den XP. Ein manipuliertes Feld
soll nie gewinnen.

## Stolperfallen der Werkzeuge

- **`legacy-peer-deps=true` in `.npmrc` ist nötig.** Ohne das Flag stürzt npm 11
  beim Auflösen der Peer-Abhängigkeiten von Vitest ab
  (`Cannot read properties of null (reading 'edgesOut')`).
- **`HashRouter`, nicht `BrowserRouter`.** Das gebaute `dist/` soll sich auch
  ohne Server mit SPA-Fallback öffnen lassen.
- **Dateien mit Komponente *und* Hook brechen Fast Refresh.** Deshalb liegen
  `GameContext`/`useGame` in `src/progress/gameContext.ts`, getrennt von
  `GameProvider.tsx`.
- **Tailwind-Zustandsklassen exklusiv wählen.** Zwei konkurrierende
  `bg-*`-Utilities in einer Klassenliste entscheidet die Stylesheet-Reihenfolge,
  nicht die Reihenfolge im String. Zustände über ein Mapping auswählen.
- **`clip-path` schneidet Kinder ab.** Abzeichen gehören in die gekerbte Fläche
  hinein, nicht als `absolute -top-2` daneben.
- **React-Purity-Lint.** `performance.now()` darf nicht im Render stehen, auch
  nicht in `useRef(...)` – im Effekt setzen.

## Gestaltung

Indigo-Dämmerung als Grund, Messing als Struktur-Akzent, gekerbte Panels
(`.platte`, `.platte-klein`, `.hexagon` in `src/index.css`) statt runder Karten.
Anton als Display-, Fira Sans als Textschrift, beide lokal über `@fontsource`
eingebunden, damit die App offline läuft.

Jede Wortart hat eine **feste** Farbe (`src/ui/categoryColors.ts`) – das Kind
lernt die Zuordnung mit. Farbe wird immer zusätzlich durch die Siegel-Ziffer
abgesichert.
