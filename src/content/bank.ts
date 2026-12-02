/**
 * Handgeschriebene Aufgaben, nach Thema.
 *
 * Nur die statischen Dateien. Die spielbare Bank entsteht in
 * engine/exerciseBank.ts, wo sie mit den erzeugten Aufgaben zusammenkommt -
 * content darf nichts aus engine importieren.
 *
 * Die Struktur prüft der Content-Validator in einem Test, nicht die Laufzeit.
 */

import adverbienRaw from "./exercises/adverbien.json";
import kasusRaw from "./exercises/kasus.json";
import passivRaw from "./exercises/passiv.json";
import pronomenRaw from "./exercises/pronomen.json";
import satzgliederRaw from "./exercises/satzglieder.json";
import wortartenRaw from "./exercises/wortarten.json";
import zeitformenRaw from "./exercises/zeitformen.json";
import type { TopicId } from "./topics";

export const STATIC_EXERCISE_BANK: Partial<Record<TopicId, unknown[]>> = {
  wortarten: wortartenRaw,
  kasus: kasusRaw,
  zeitformen: zeitformenRaw,
  pronomen: pronomenRaw,
  satzglieder: satzgliederRaw,
  adverbien: adverbienRaw,
  passiv: passivRaw,
};
