import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/engine/random";
import { LOOT_ITEMS } from "@/game/items";
import {
  DAILY_QUEST_GOAL,
  DAILY_QUEST_XP,
  claimDailyQuest,
  dailyProgress,
  dailyQuestState,
} from "./dailyQuest";
import { createNewSave } from "./save";
import type { Save } from "./save";

const HEUTE = new Date(2026, 11, 2, 18, 0);
const GESTERN = new Date(2026, 11, 1, 18, 0);

function antwort(at: Date) {
  return {
    at: at.toISOString(),
    topicId: "wortarten" as const,
    skillTags: ["wortart.nomen"],
    correct: true,
    ms: 3000,
  };
}

function saveMit(antworten: Date[], anpassen: (save: Save) => void = () => {}): Save {
  const save = createNewSave();
  save.history = antworten.map(antwort);
  anpassen(save);
  return save;
}

describe("dailyProgress", () => {
  it("ist 0 ohne Antworten", () => {
    expect(dailyProgress(createNewSave(), HEUTE)).toBe(0);
  });

  it("zählt nur die Antworten von heute", () => {
    const save = saveMit([GESTERN, GESTERN, GESTERN, HEUTE]);
    expect(dailyProgress(save, HEUTE)).toBe(1);
  });

  it("deckelt beim Tagesziel", () => {
    const save = saveMit([HEUTE, HEUTE, HEUTE, HEUTE, HEUTE]);
    expect(dailyProgress(save, HEUTE)).toBe(DAILY_QUEST_GOAL);
  });

  it("ignoriert unlesbare Zeitstempel", () => {
    const save = saveMit([HEUTE]);
    save.history = [...save.history, { ...antwort(HEUTE), at: "kein Datum" }];
    expect(dailyProgress(save, HEUTE)).toBe(1);
  });
});

describe("dailyQuestState", () => {
  it("ist offen, solange zu wenige Aufgaben gelöst sind", () => {
    expect(dailyQuestState(saveMit([HEUTE, HEUTE]), HEUTE)).toBe("offen");
  });

  it("wird abholbar, sobald das Ziel erreicht ist", () => {
    const save = saveMit(Array(DAILY_QUEST_GOAL).fill(HEUTE));
    expect(dailyQuestState(save, HEUTE)).toBe("abholbar");
  });

  it("ist erledigt, wenn sie heute schon abgeholt wurde", () => {
    const save = saveMit(Array(DAILY_QUEST_GOAL).fill(HEUTE), (s) => {
      s.questClaimedDay = "2026-12-02";
    });
    expect(dailyQuestState(save, HEUTE)).toBe("erledigt");
  });

  it("öffnet sich am nächsten Tag wieder", () => {
    const save = saveMit(Array(DAILY_QUEST_GOAL).fill(HEUTE), (s) => {
      s.questClaimedDay = "2026-12-01";
    });
    expect(dailyQuestState(save, HEUTE)).toBe("abholbar");
  });
});

describe("claimDailyQuest", () => {
  const fertig = () => saveMit(Array(DAILY_QUEST_GOAL).fill(HEUTE));

  it("gibt Bonus-XP und eine Truhe", () => {
    const { save, effect } = claimDailyQuest(fertig(), { now: HEUTE, random: mulberry32(3) });
    expect(effect.claimed).toBe(true);
    expect(effect.xpBonus).toBe(DAILY_QUEST_XP);
    expect(save.hero.xp).toBe(DAILY_QUEST_XP);
    expect(effect.loot?.item).not.toBeNull();
    expect(save.inventory).toContain(effect.loot?.item?.id);
  });

  it("merkt sich den Tag, damit es nur einmal geht", () => {
    const erste = claimDailyQuest(fertig(), { now: HEUTE, random: mulberry32(3) });
    expect(erste.save.questClaimedDay).toBe("2026-12-02");

    const zweite = claimDailyQuest(erste.save, { now: HEUTE, random: mulberry32(4) });
    expect(zweite.effect.claimed).toBe(false);
    expect(zweite.save.hero.xp).toBe(erste.save.hero.xp);
  });

  it("gibt nichts, solange das Ziel nicht erreicht ist", () => {
    const { save, effect } = claimDailyQuest(saveMit([HEUTE]), {
      now: HEUTE,
      random: mulberry32(3),
    });
    expect(effect.claimed).toBe(false);
    expect(save.hero.xp).toBe(0);
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const vorher = fertig();
    claimDailyQuest(vorher, { now: HEUTE, random: mulberry32(3) });
    expect(vorher.hero.xp).toBe(0);
    expect(vorher.questClaimedDay).toBeNull();
  });

  it("schaltet mit, wenn der Bonus ein Level hebt", () => {
    const save = saveMit(Array(DAILY_QUEST_GOAL).fill(HEUTE), (s) => {
      s.inventory = [...s.inventory, ...LOOT_ITEMS.map((item) => item.id)];
      s.hero.xp = 0;
    });
    const { save: danach, effect } = claimDailyQuest(save, { now: HEUTE, random: mulberry32(3) });

    // Alles gefunden: Die Truhe gibt XP, zusammen mit dem Bonus reicht das für Level 3.
    expect(effect.loot?.item).toBeNull();
    expect(danach.hero.xp).toBeGreaterThan(DAILY_QUEST_XP);
    expect(effect.unlocked.map((item) => item.id)).toContain("waffe-holzschwert");
  });
});
