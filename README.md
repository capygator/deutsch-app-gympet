# Heldenreise

Ein Grammatik-Lernspiel für die 7. Klasse am deutschen Gymnasium. Gebaut für
einen 12-jährigen Gamer, den Übungsblätter kaltlassen und Levelaufstiege nicht.

![Die Karte der Heldenreise mit sieben Regionen, Avatar, Level und Punktestand](docs/screenshots/karte.png)

Der Held reist durch sieben Grammatik-Regionen. Richtige Antworten geben XP, XP
geben Level, Level geben Rüstung. Sechs von acht Punkten öffnen die nächste
Region.

Die App läuft vollständig lokal im Browser: kein Server, kein Konto, keine
Werbung, kein Tracking. Der Spielstand liegt im `localStorage` und verlässt den
Rechner nicht.

## Wörter brandmarken statt ankreuzen

![Eine Aufgabe: die Wörter eines Satzes werden Wortarten zugeordnet](docs/screenshots/quest.png)

Die wichtigste Aufgabenform: Ein Siegel wählen (Maus oder Zifferntaste), dann
die passenden Wörter antippen. Jede Wortart hat eine **feste** Farbe über die
ganze App hinweg – Nomen sind immer eisblau, Verben immer glutorange. Die
Zuordnung lernt sich nebenbei mit.

Nach dem Prüfen tritt die Siegelfarbe zurück: Jede Kachel wird grün (✓) oder
rot (✗), ein vergessenes Wort zählt als falsch. Darunter steht immer eine
Erklärung – dort passiert das eigentliche Lernen, nicht beim Anklicken.

## Der Stoff

| # | Region | Inhalt | Status |
|---|---|---|---|
| 1 | Wortarten-Wald | Nomen, Verb, Artikel, Adjektiv, Präposition, Konjunktion, Adverb | 30 Aufgaben |
| 2 | Kasus-Katakomben | Nominativ, Genitiv, Dativ, Akkusativ, Wechselpräpositionen | 30 Aufgaben |
| 3 | Zeitformen-Zitadelle | Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I | 30 Aufgaben + 176 erzeugte |
| 4 | Pronomen-Pfad | Personal-, Possessiv-, Demonstrativ-, Relativ-, Reflexiv-, Interrogativ-, Indefinitpronomen | 30 Aufgaben |
| 5 | Satzglied-Steppe | Subjekt, Objekte, adverbiale Bestimmungen | 30 Aufgaben |
| 6 | Adverbien-Abgrund | Adverbarten, Abgrenzung zum Adjektiv | 30 Aufgaben |
| 7 | Passiv-Palast | Vorgangspassiv, Umformung Aktiv ↔ Passiv | 30 Aufgaben |

Die Aufgaben sind von Hand geschrieben und geprüft. In der Zeitformen-Region
kommen erzeugte Umform-Aufgaben dazu: Ein Lexikon mit 44 Verben – inklusive
starker, gemischter und trennbarer – wird mit festen Satzgerüsten zu Aufgaben
kombiniert, die sich nicht auswendig lernen lassen. Erzeugt wird **beim Laden**,
nicht pro Runde, damit auch diese Aufgaben durch denselben Validator laufen.

Kein Sprachmodell zur Laufzeit: Die App soll offline laufen, nichts kosten und
keine falsche Grammatik als richtig verkaufen. Ein Content-Validator läuft als
Test über die komplette Aufgabenbank und besteht auf eindeutigen IDs, genau
einer richtigen Antwort und bekannten Lernzielen.

## Spielmechanik

- **XP und Level** – jede richtige Antwort gibt XP, eine Serie multipliziert
  sie. Die Levelkurve ist so gelegt, dass bei 15 Minuten pro Schultag das
  Höchstlevel am Ende eines Schuljahres fällt.
- **Rüstung** – sechs Stufen von der Leinenkluft bis zum Mythrilpanzer,
  sichtbar am Avatar. Rein kosmetisch, nichts davon macht Aufgaben leichter.
- **Punkte und Bestenliste** – jede richtige Antwort ist ein Punkt, jede Runde
  landet in der Bestenliste. Der Gegner ist der eigene Rekord.
- **Fundstücke und Truhen** – 16 Helme, Waffen und Umhänge in vier
  Seltenheitsstufen, dazu acht Farben. Nach jeder Runde öffnet sich eine Truhe,
  auch nach einer verlorenen.
- **Boss-Kampf** – freiwillig, zwölf Aufgaben quer durch die Region, keine
  Tipps, drei Leben. Garantiert episch und bringt den Status „Gemeistert".
- **Tagesquest** – drei Aufgaben am Tag genügen. Verpassen kostet nichts.
- **Wiedervorlage nach Leitner** – jedes Lernziel wandert durch fünf Boxen.
  Was sitzt, kommt seltener; was danebengeht, kommt morgen wieder.
- **Keine Bestrafung** – eine abgerissene Tagesserie kostet nichts, Items gehen
  nie verloren, es gibt keine Zeitdruck-Mechanik.

## Ohne Maus

Jede Aufgabe lässt sich allein mit der Tastatur lösen: **Ziffern** wählen das
Siegel, die Option oder die nächste Kachel, die **Rücktaste** nimmt eine Kachel
zurück, **Enter** prüft und geht danach weiter. Die Ziffern stehen sichtbar auf
den Kacheln, damit niemand sie raten muss.

Enter greift dabei nur innerhalb der Aufgabe. „ZUR KARTE“, der Ton-Schalter und
die Knöpfe am Rundenende behalten ihr eigenes Enter – sonst wäre die Tastatur
genau dort tot, wo man sie gerade braucht.

Die Klänge – vier kurze Tonfolgen für richtig, falsch, Levelaufstieg und Truhe –
entstehen im Browser aus ein paar Schwingungen, statt als Audiodateien
mitgeliefert zu werden. Abschalten geht in der Helden-Schiene und im
Boss-Kampf; die Einstellung bleibt erhalten.

## Loslegen

```bash
npm install
npm run dev
```

Dann `http://localhost:5173` öffnen. Gebaut wird mit `npm run build`; das
Ergebnis in `dist/` ist eine statische Seite, die sich auch ohne Server öffnen
lässt.

Node 20.19 oder neuer (ab 22 mindestens 22.12 – so verlangt es Vite 7). Das
mitgelieferte `.npmrc` setzt `legacy-peer-deps`, weil npm 11 sonst beim
Auflösen der Peer-Abhängigkeiten von Vitest abstürzt.

## Entwicklung

```bash
npm test     # Vitest
npm run lint # ESLint
npm run build
```

Vite, React 19, TypeScript (strict), Tailwind 4, Vitest. Die Abhängigkeiten
laufen nur in eine Richtung:

```
ui → progress → engine → content
```

`engine` (Bewertung, Aufgabenauswahl) und `progress` (XP, Leitner-Boxen,
Spielstand) sind reine Funktionen ohne DOM-Bezug und entsprechend dicht
getestet. Wer hier mitarbeiten will, findet die Hausregeln in
[CLAUDE.md](CLAUDE.md) – unter anderem die Autorenregeln für neue Aufgaben.

## Stand

**Alle sieben Regionen sind bespielbar**, insgesamt 386 Aufgaben in fünf
Aufgabentypen. Das Spielgerüst steht vollständig: Karte, Bestenliste,
Helden-Screen, Truhen, Boss-Kämpfe und Tagesquest. Die Elternansicht zeigt
Übungszeit, Fortschritt je Region und Fehlerschwerpunkte in Klartext.

Zum Neuanfangen: Der Helden-Screen hat unten „Spiel zurücksetzen“. Dort lässt
sich auch der Heldenname ändern.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
