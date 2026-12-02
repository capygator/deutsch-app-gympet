import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/engine/random";
import { LOOT_ITEMS } from "@/game/items";
import { TOPIC_IDS } from "@/content/topics";
import { topicsWithContent } from "@/engine/exerciseBank";
import { BOSS_LIVES, BOSS_SIZE, bossAvailable, completeBoss } from "./boss";

/**
 * Eine Region, die noch keine Aufgaben hat. Wird gesucht statt benannt - sonst
 * bricht der Test jedes Mal, wenn eine Region Inhalt bekommt.
 */
function regionOhneAufgaben() {
  const bespielt = new Set(topicsWithContent());
  const leer = TOPIC_IDS.find((id) => !bespielt.has(id));
  if (!leer) throw new Error("alle Regionen haben Inhalt - Test anpassen");
  return leer;
}
import { createNewSave } from "./save";
import type { Save } from "./save";

const NOW = new Date(2026, 11, 2, 18, 0);

function saveMit(anpassen: (save: Save) => void = () => {}): Save {
  const save = createNewSave();
  anpassen(save);
  return save;
}

const bestanden = { topicId: "wortarten" as const, mistakes: 2, answered: BOSS_SIZE, now: NOW, random: mulberry32(4) };

describe("Boss-Regeln", () => {
  it("gibt drei Leben, erlaubt also zwei Fehler", () => {
    expect(BOSS_LIVES).toBe(3);
  });

  it("besteht aus mehr Aufgaben als eine normale Runde", () => {
    expect(BOSS_SIZE).toBeGreaterThan(8);
  });
});

describe("bossAvailable", () => {
  it("bleibt zu, solange die Region nicht sauber geschafft ist", () => {
    const save = saveMit((s) => {
      s.runs = [{ at: NOW.toISOString(), topicId: "wortarten", points: 5, total: 8 }];
    });
    expect(bossAvailable(save, "wortarten")).toBe(false);
  });

  it("öffnet, sobald eine Runde die Schwelle erreicht hat", () => {
    const save = saveMit((s) => {
      s.runs = [{ at: NOW.toISOString(), topicId: "wortarten", points: 6, total: 8 }];
    });
    expect(bossAvailable(save, "wortarten")).toBe(true);
  });

  it("bleibt zu für eine Region ohne Aufgaben", () => {
    const leer = regionOhneAufgaben();
    const save = saveMit((s) => {
      s.regions[leer].unlocked = true;
      s.runs = [{ at: NOW.toISOString(), topicId: leer, points: 8, total: 8 }];
    });
    expect(bossAvailable(save, leer)).toBe(false);
  });
});

describe("completeBoss bei bestandenem Kampf", () => {
  it("markiert die Region als gemeistert", () => {
    const { save, effect } = completeBoss(saveMit(), bestanden);
    expect(effect.passed).toBe(true);
    expect(save.regions.wortarten.bossCleared).toBe(true);
  });

  it("gibt garantiert ein episches Fundstück", () => {
    const { save, effect } = completeBoss(saveMit(), bestanden);
    expect(effect.loot?.item?.rarity).toBe("episch");
    expect(save.inventory).toContain(effect.loot?.item?.id);
  });

  it("weicht aus, wenn alles Epische schon gefunden ist", () => {
    const save = saveMit((s) => {
      s.inventory = [...s.inventory, ...LOOT_ITEMS.filter((i) => i.rarity === "episch").map((i) => i.id)];
    });
    const { effect } = completeBoss(save, bestanden);
    expect(effect.loot?.item).not.toBeNull();
    expect(effect.loot?.item?.rarity).not.toBe("episch");
  });

  it("taucht nicht in der Bestenliste auf", () => {
    const { save } = completeBoss(saveMit(), bestanden);
    expect(save.runs).toEqual([]);
  });

  it("lässt den übergebenen Spielstand unverändert", () => {
    const vorher = saveMit();
    completeBoss(vorher, bestanden);
    expect(vorher.regions.wortarten.bossCleared).toBe(false);
  });
});

describe("completeBoss bei verlorenem Kampf", () => {
  it("zählt drei Fehler als verloren", () => {
    const { save, effect } = completeBoss(saveMit(), { ...bestanden, mistakes: 3, answered: 7 });
    expect(effect.passed).toBe(false);
    expect(save.regions.wortarten.bossCleared).toBe(false);
  });

  it("gibt keine Beute", () => {
    const { effect } = completeBoss(saveMit(), { ...bestanden, mistakes: 3, answered: 7 });
    expect(effect.loot).toBeNull();
  });

  it("wertet einen Abbruch vor der letzten Aufgabe als verloren", () => {
    const { effect } = completeBoss(saveMit(), { ...bestanden, mistakes: 0, answered: BOSS_SIZE - 1 });
    expect(effect.passed).toBe(false);
  });

  it("nimmt nichts weg", () => {
    const start = saveMit((s) => {
      s.hero.xp = 500;
      s.inventory = [...s.inventory, "helm-eisenhelm"];
    });
    const { save } = completeBoss(start, { ...bestanden, mistakes: 3, answered: 4 });
    expect(save.hero.xp).toBe(500);
    expect(save.inventory).toContain("helm-eisenhelm");
  });
});

describe("completeBoss bei Wiederholung", () => {
  it("gibt auch beim zweiten Sieg Beute", () => {
    const ersterSieg = completeBoss(saveMit(), bestanden);
    const zweiterSieg = completeBoss(ersterSieg.save, { ...bestanden, random: mulberry32(11) });
    expect(zweiterSieg.effect.loot?.item).not.toBeNull();
    expect(zweiterSieg.effect.loot?.item?.id).not.toBe(ersterSieg.effect.loot?.item?.id);
  });
});
