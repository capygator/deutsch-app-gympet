/**
 * Themen der Heldenreise und die zentrale Registry der Skill-Tags.
 *
 * Mastery und Elternansicht rechnen auf Skill-Tags, nicht auf Aufgaben-IDs.
 * Dadurch bleibt der Fortschritt erhalten, wenn später neue Aufgaben zu einem
 * bereits geübten Tag nachgeliefert werden.
 */

export const TOPIC_IDS = [
  "wortarten",
  "kasus",
  "zeitformen",
  "pronomen",
  "satzglieder",
  "adverbien",
  "passiv",
] as const;

export type TopicId = (typeof TOPIC_IDS)[number];

export type Topic = {
  id: TopicId;
  /** Name der Region auf der Karte. */
  title: string;
  /** Fachlicher Untertitel, damit der Lehrplanbezug sichtbar bleibt. */
  subtitle: string;
  /** Reihenfolge auf der Heldenreise, beginnend bei 1. */
  order: number;
  /** Von Anfang an offen, ohne vorher einen Boss zu besiegen. */
  openFromStart: boolean;
  skillTags: readonly string[];
};

export const TOPICS: Readonly<Record<TopicId, Topic>> = {
  wortarten: {
    id: "wortarten",
    title: "Wortarten-Wald",
    subtitle: "Nomen, Verb, Artikel, Adjektiv, Präposition, Konjunktion, Adverb",
    order: 1,
    openFromStart: true,
    skillTags: [
      "wortart.nomen",
      "wortart.verb",
      "wortart.artikel",
      "wortart.adjektiv",
      "wortart.praeposition",
      "wortart.konjunktion",
      "wortart.adverb",
      "wortart.pronomen",
    ],
  },
  kasus: {
    id: "kasus",
    title: "Kasus-Katakomben",
    subtitle: "Nominativ, Genitiv, Dativ, Akkusativ",
    order: 2,
    openFromStart: false,
    skillTags: [
      "kasus.nominativ",
      "kasus.genitiv",
      "kasus.dativ",
      "kasus.akkusativ",
      "kasus.fragewort",
      "kasus.praeposition-fest",
      "kasus.wechselpraeposition",
    ],
  },
  zeitformen: {
    id: "zeitformen",
    title: "Zeitformen-Zitadelle",
    subtitle: "Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I",
    order: 3,
    openFromStart: false,
    skillTags: [
      "zeitform.praesens",
      "zeitform.praeteritum",
      "zeitform.perfekt",
      "zeitform.plusquamperfekt",
      "zeitform.futur1",
      "zeitform.hilfsverb",
      "zeitform.partizip2",
      "zeitform.trennbar",
    ],
  },
  pronomen: {
    id: "pronomen",
    title: "Pronomen-Pfad",
    subtitle: "Personal-, Possessiv-, Demonstrativ-, Relativ-, Reflexiv-, Interrogativ-, Indefinitpronomen",
    order: 4,
    openFromStart: false,
    skillTags: [
      "pronomen.personal",
      "pronomen.possessiv",
      "pronomen.demonstrativ",
      "pronomen.relativ",
      "pronomen.reflexiv",
      "pronomen.interrogativ",
      "pronomen.indefinit",
    ],
  },
  satzglieder: {
    id: "satzglieder",
    title: "Satzglied-Steppe",
    subtitle: "Subjekt, Akkusativobjekt und adverbiale Bestimmungen",
    order: 5,
    openFromStart: false,
    skillTags: [
      "satzglied.subjekt",
      "satzglied.akkusativobjekt",
      "satzglied.dativobjekt",
      "adverbial.temporal",
      "adverbial.lokal",
      "adverbial.modal",
      "adverbial.kausal",
    ],
  },
  adverbien: {
    id: "adverbien",
    title: "Adverbien-Abgrund",
    subtitle: "Adverbarten und die Abgrenzung zum Adjektiv",
    order: 6,
    openFromStart: false,
    skillTags: [
      "adverb.temporal",
      "adverb.lokal",
      "adverb.modal",
      "adverb.kausal",
      "adverb.vs-adjektiv",
    ],
  },
  passiv: {
    id: "passiv",
    title: "Passiv-Palast",
    subtitle: "Vorgangspassiv und die Umformung von Aktiv und Passiv",
    order: 7,
    openFromStart: false,
    skillTags: [
      "passiv.erkennen",
      "passiv.vorgangspassiv",
      "passiv.aktiv-zu-passiv",
      "passiv.passiv-zu-aktiv",
      "passiv.taeter-von-dativ",
    ],
  },
};

/**
 * Lesbare Namen der Lernziele.
 *
 * Die Tags selbst sind Identifier (`wortart.praeposition`). In der
 * Elternansicht stehen sie dagegen als Klartext – ein Bericht, der
 * „kasus.praeposition-fest“ meldet, hilft niemandem.
 */
export const SKILL_TAG_LABELS: Readonly<Record<string, string>> = {
  "wortart.nomen": "Nomen",
  "wortart.verb": "Verb",
  "wortart.artikel": "Artikel",
  "wortart.adjektiv": "Adjektiv",
  "wortart.praeposition": "Präposition",
  "wortart.konjunktion": "Konjunktion",
  "wortart.adverb": "Adverb",
  "wortart.pronomen": "Pronomen",

  "kasus.nominativ": "Nominativ",
  "kasus.genitiv": "Genitiv",
  "kasus.dativ": "Dativ",
  "kasus.akkusativ": "Akkusativ",
  "kasus.fragewort": "Fragewörter der Fälle",
  "kasus.praeposition-fest": "Präpositionen mit festem Fall",
  "kasus.wechselpraeposition": "Wechselpräpositionen",

  "zeitform.praesens": "Präsens",
  "zeitform.praeteritum": "Präteritum",
  "zeitform.perfekt": "Perfekt",
  "zeitform.plusquamperfekt": "Plusquamperfekt",
  "zeitform.futur1": "Futur I",
  "zeitform.hilfsverb": "Hilfsverb haben oder sein",
  "zeitform.partizip2": "Partizip II",
  "zeitform.trennbar": "Trennbare Verben",

  "pronomen.personal": "Personalpronomen",
  "pronomen.possessiv": "Possessivpronomen",
  "pronomen.demonstrativ": "Demonstrativpronomen",
  "pronomen.relativ": "Relativpronomen",
  "pronomen.reflexiv": "Reflexivpronomen",
  "pronomen.interrogativ": "Interrogativpronomen",
  "pronomen.indefinit": "Indefinitpronomen",

  "satzglied.subjekt": "Subjekt",
  "satzglied.akkusativobjekt": "Akkusativobjekt",
  "satzglied.dativobjekt": "Dativobjekt",
  "adverbial.temporal": "Zeitangabe",
  "adverbial.lokal": "Ortsangabe",
  "adverbial.modal": "Angabe der Art und Weise",
  "adverbial.kausal": "Grundangabe",

  "adverb.temporal": "Temporaladverb",
  "adverb.lokal": "Lokaladverb",
  "adverb.modal": "Modaladverb",
  "adverb.kausal": "Kausaladverb",
  "adverb.vs-adjektiv": "Adverb oder Adjektiv",

  "passiv.erkennen": "Passiv erkennen",
  "passiv.vorgangspassiv": "Vorgangspassiv",
  "passiv.aktiv-zu-passiv": "Aktiv zu Passiv umformen",
  "passiv.passiv-zu-aktiv": "Passiv zu Aktiv umformen",
  "passiv.taeter-von-dativ": "Täter mit von und Dativ",
};

/** Klartext zu einem Lernziel; notfalls der Tag selbst. */
export function skillTagLabel(tag: string): string {
  return SKILL_TAG_LABELS[tag] ?? tag;
}

/** Alle gültigen Skill-Tags. Der Content-Validator prüft dagegen. */
export const ALL_SKILL_TAGS: readonly string[] = TOPIC_IDS.flatMap(
  (topicId) => TOPICS[topicId].skillTags
);

const SKILL_TAG_SET = new Set(ALL_SKILL_TAGS);

export function isSkillTag(value: string): boolean {
  return SKILL_TAG_SET.has(value);
}

/** Themen in der Reihenfolge der Heldenreise. */
export const TOPICS_IN_ORDER: readonly Topic[] = TOPIC_IDS.map((id) => TOPICS[id]).sort(
  (a, b) => a.order - b.order
);

/** Das Thema, das nach dem angegebenen freigeschaltet wird. */
export function nextTopicId(topicId: TopicId): TopicId | undefined {
  const index = TOPICS_IN_ORDER.findIndex((topic) => topic.id === topicId);
  return TOPICS_IN_ORDER[index + 1]?.id;
}
