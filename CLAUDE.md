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
| `src/content/` | Aufgabenbank (alle sieben Regionen), Verb-Lexikon, zod-Schemata, Themen- und Skill-Tag-Registry |
| `src/engine/` | Bewertung (`grade`), Auswahl (`select`), Content-Validator, Zufall |
| `src/progress/` | XP-Kurve, Leitner-Mastery, Bestenliste, Spielstand, Persistenz, React-Context |
| `src/game/` | Item-Katalog, Avatar-SVG |
| `src/ui/` | Screens, Aufgabentypen, Komponenten |

## Regeln, die beim Arbeiten leicht verletzt werden

**Deutsche Texte brauchen echte Umlaute.** UI-Strings, Content-JSON und
Kommentare schreiben „Präposition", nicht „Praeposition". Code-Identifier
bleiben dagegen ASCII (`praeteritum3sg`, `wortart.praeposition`, Slot
`ruestung`) – die Trennung ist Absicht, nicht Inkonsistenz.

**Fachbegriffe sind verbindlich:** Akkusativ, Possessivpronomen, Adverbien,
adverbiale Bestimmungen, Vorgangspassiv, Futur I.

**Regionen öffnen sich ab 6 von 8 Punkten.** `completeRound()` in
`src/progress/actions.ts`, Schwelle als Anteil in `UNLOCK_SCORE` (0.75), damit
die Regel eine andere Rundenlänge überlebt. Nur Region 1 ist von Anfang an
offen. Der Boss-Kampf (Phase 2) kommt als zweiter Weg dazu, ersetzt diese Regel
aber nicht.

**Erzeugte Aufgaben entstehen beim Laden, nicht pro Runde.**
`engine/generators/tenses.ts` baut die Umform-Aufgaben einmal aus dem
Verb-Lexikon. Dadurch laufen sie durch denselben Content-Validator wie die
handgeschriebenen und sind in Tests prüfbar — ein Generator, der erst zur
Spielzeit arbeitet, wäre genau das nicht.

**Die Bank wird in `engine/exerciseBank.ts` zusammengesetzt**, nicht in
`content/bank.ts`. Grund ist die Abhängigkeitsrichtung: Der Generator liegt in
`engine`, und `content` darf nichts aus `engine` importieren. `content/bank.ts`
hält nur die statischen JSON-Dateien.

**Verbformen stehen im Lexikon, nicht in Regeln.** Deutsche Stammformen sind zu
unregelmäßig zum Berechnen. `conjugate.ts` baut ausschließlich den einfachen
Hauptsatz in der 3. Person Singular — alles darüber hinaus (Nebensätze,
wechselnde Objekte) wäre die Stelle, an der ein Generator falsche Sätze
erzeugt, und ein falscher Satz ist schlimmer als ein fehlender.

**Die Elternansicht liest nur.** `progress/parentReport.ts` enthält
ausschließlich Selektoren über `save.history`. Geschrieben wird von dort aus
nur die PIN und – auf ausdrückliche Bestätigung – Zurücksetzen und Import.

**Die PIN ist keine Sicherheitsmaßnahme** und darf auch nicht als solche
beschrieben werden. Der Spielstand liegt unverschlüsselt im `localStorage`;
die PIN hält ein Kind vom Zurücksetzen ab, mehr nicht. Die Oberfläche sagt das
offen.

**Fehlerschwerpunkte brauchen zwei Filter:** Mindest-Stichprobe (fünf Versuche,
steckt in `weakestTags`) **und** Mindest-Fehlerquote (`SCHWERPUNKT_AB`, 25 %).
Ohne die zweite wird die Liste zur Rangliste aller Lernziele und begräbt die
echten Problemfälle unter Einträgen mit 12 % Fehlern.

**Jeder Skill-Tag braucht einen Klartext** in `SKILL_TAG_LABELS`
(`content/topics.ts`). Ein Test hält beide Richtungen dicht: kein Tag ohne
Bezeichnung, keine Bezeichnung ohne Tag.

**Die Tagesquest wird abgeleitet, nicht mitgezählt.** `dailyProgress()` in
`src/progress/dailyQuest.ts` liest den Tagesfortschritt aus `save.history`;
gespeichert wird nur `questClaimedDay`. So gibt es keinen zweiten Zähler, der
mit der Wahrheit auseinanderlaufen kann. Abgeholt wird per Klick, nicht
automatisch — sonst ginge der Moment im Rundenende unter.

**Overlays gehören per Portal an den `body`.** `.platte` setzt ein `clip-path`,
und das macht jedes Element mit so einer Klasse zum Bezugsrahmen für
`position: fixed`. Ein Dialog innerhalb der Helden-Schiene wird sonst
abgeschnitten — in jsdom fällt das nicht auf, nur im Browser.

**Der Boss ist kein Tor.** `src/progress/boss.ts`: Die nächste Region öffnet
weiterhin eine normale Runde ab `UNLOCK_SCORE`. Der Boss ist der freiwillige
Härtetest — 12 Aufgaben quer durch alle Skill-Tags der Region, keine Tipps,
drei Leben — und das Einzige, was garantiert episch belohnt. Er erscheint erst,
wenn die Region schon einmal sauber gelaufen ist (`bossAvailable`), und
Boss-Kämpfe landen **nicht** in `save.runs`: Die Bestenliste misst Runden zu
acht Aufgaben, ein Kampf zu zwölf würde sie verfälschen.

**Beute ist rein kosmetisch und hängt nicht an Leistung.** `rollLoot()` in
`src/game/rewards.ts`: Jede beendete Runde öffnet eine Truhe, auch eine
verlorene – sonst bekäme ausgerechnet das Kind nichts, das gerade übt. Gezogen
wird nur aus dem, was noch fehlt; ist eine Stufe erschöpft, wird abgestiegen,
und erst wenn gar nichts mehr übrig ist, gibt es XP. Rüstungsstufen sind
**nicht** in der Truhe – die kommen ausschließlich über Levelaufstiege
(`LOOT_ITEMS` filtert auf Items ohne `unlockLevel`).

**Aussehen steht in `game/avatar/looks.tsx`, nicht im Katalog.** Jedes Item
nennt ein `look`; die Tabellen dort sagen, wie es gezeichnet wird. Ein Item
ohne bekannte Variante lässt den Slot leer, statt das Bild zu zerlegen.

**Zwei Zahlen, zwei Zwecke.** *Punkte* sind die richtigen Antworten einer Runde
und speisen die Bestenliste. *XP* sind das Heldenlevel und die Ausrüstung, mit
Combo-Multiplikator. Beide Zahlen werden in der Oberfläche immer beschriftet,
nie nackt gezeigt.

**Die Bestenliste misst sich an einem selbst.** Jede Runde landet als Lauf in
`save.runs`; `src/progress/leaderboard.ts` liest daraus Rekorde und
Gesamtpunkte. **`save.runs` ist die einzige Quelle für jede Punkteanzeige** –
`regions[topicId].bestScore` hält dieselbe Tatsache, wird von der Oberfläche
aber nicht gelesen. Der allererste Lauf einer Region zählt nie als Rekord.

**`finishRound` genau einmal pro Runde**, im Klick-Handler der letzten Aufgabe.
Niemals in einem Effekt: React führt Effekte in der Entwicklung doppelt aus,
das ergäbe zwei Läufe in der Bestenliste.

**Enter gehört der Aufgabe nur innerhalb des Aufgaben-Panels.**
`src/ui/useEnterBestaetigung.ts`. Ein globaler Enter-Griff ist schnell
geschrieben und ebenso schnell zu weit: Er macht „ZUR KARTE“ tot (Links haben
anders als Knöpfe keine Leertaste als Ausweg), lässt den Ton-Schalter die
Aufgabe prüfen und sperrt am Rundenende NOCHMAL aus. Deshalb prüft der Hook
Ziel und Zustand, ruft `preventDefault()` nur, wenn er wirklich handelt, und
überlässt dem Prüfen-Knopf (`data-enter-eigen`) seinen eigenen Klick.

**Overlays brauchen eine Tastatur.** `src/ui/useDialogTastatur.ts` setzt beim
Öffnen den Fokus auf den Weiter-Knopf und nimmt Escape an. Ohne das ist jedes
Overlay eine Sackgasse: Die Aufgabenscreens geben ihr Enter bei offenem Dialog
ab, und der Dialog nähme es nicht an.

**Klänge entstehen, sie werden nicht geladen.** `src/game/sound.ts` baut vier
kurze Tonfolgen in der Web Audio API. Keine Audiodateien: Die App soll offline
laufen, und das Bündel soll nicht dafür wachsen. Ob überhaupt getönt wird,
entscheidet **allein** `useKlang` am Spielstand – ein zweiter Schalter im
Modul würde mit `save.settings.sound` auseinanderlaufen.

**Neue Spielstandfelder bekommen einen Standardwert, keine Pflicht.**
`settings` in `save.ts` steht als `z.object({...}).default({...})`. Pflichtig
nähme ein Spielstand aus einer Version davor den Reparaturpfad, und die
Oberfläche meldete eine Beschädigung, die es nicht gibt.

**Das Urteil hängt in keinem Aufgabentyp allein an der Farbe.** Nach dem Prüfen
tragen die betroffenen Kacheln ein ✓ oder ✗, ein `data-state` und das Urteil im
Namen des Knopfes. Eine Tönung mit Ring allein ist zu wenig – das war in der
Auswahlaufgabe einmal so und ging unter.

**Keine Freitext-Bewertung.** Alle Aufgabentypen sind automatisch auswertbar.
Umlaut-, ß- und Groß-Klein-Normalisierung ist bewusst ausgeschlossen.

**Die Schutzpfade für eine Region ohne Aufgaben** lassen sich nicht mehr über
echte Daten herstellen, seit alle sieben Regionen Inhalt haben. Sie werden in
`engine/leereRegion.test.tsx` mit leer gestellter Bank geprüft. Die Absicherung
bleibt nötig: Sie greift, sobald jemand eine Region anlegt und die Aufgaben
nachreicht.

**Autorenregel für `tap-classify`, die kein Validator prüfen kann:** Fragt eine
Aufgabe nach genau einem Fall oder einer Wortart, darf im Satz kein weiteres
Wort dieselbe Antwort erfüllen – auch nicht in einer Präpositionalgruppe. Sonst
gibt es zwei richtige Antworten. Bei Wechselpräpositionen den Artikel immer
ausschreiben („auf dem Tisch"), nie verschmelzen („im", „ans") – an
Verschmelzungen lässt sich der Fall nicht ablesen.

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

**Nach dem Prüfen übernimmt Richtig/Falsch die Farbgebung.** Während des
Antwortens färben die Wortart-Farben die Kacheln; sobald geprüft ist, wird jede
Kachel grün (✓) oder rot (✗), und die Siegelfarben treten zurück. Mit bis zu
fünf Siegelfarben im Satz geht ein dünner Ergebnisring sonst unter – und genau
die Rückmeldung darf nicht untergehen. Ein vergessenes Wort zählt als falsch.
Das Urteil steht zusätzlich in `data-state` und im Namen des Knopfes, damit es
nicht allein an der Farbe hängt.
