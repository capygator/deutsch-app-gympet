import { beforeEach, describe, expect, it } from "vitest";
import {
  STORAGE_KEY,
  clearSave,
  exportSaveToJson,
  importSaveFromJson,
  loadSave,
  writeSave,
} from "./persist";
import { createNewSave } from "./save";

type Storage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe("loadSave und writeSave", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = fakeStorage();
  });

  it("legt bei leerem Speicher einen frischen Spielstand an", () => {
    const result = loadSave(storage);
    expect(result.outcome).toBe("fresh");
    expect(result.save.hero.xp).toBe(0);
  });

  it("liest zurück, was geschrieben wurde", () => {
    const save = { ...createNewSave({ heroName: "Finn" }) };
    save.hero.xp = 1234;
    expect(writeSave(save, storage)).toBe(true);

    const result = loadSave(storage);
    expect(result.outcome).toBe("ok");
    expect(result.save.hero.name).toBe("Finn");
    expect(result.save.hero.xp).toBe(1234);
  });

  it("fängt kaputtes JSON ab, statt die App abzuschießen", () => {
    const broken = fakeStorage({ [STORAGE_KEY]: "{das ist kein JSON" });
    const result = loadSave(broken);
    expect(result.outcome).toBe("fresh");
  });

  it("meldet einen fehlgeschlagenen Schreibversuch statt zu werfen", () => {
    const readonlyStorage: Storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("Speicher voll");
      },
      removeItem: () => {},
    };
    expect(writeSave(createNewSave(), readonlyStorage)).toBe(false);
  });

  it("löscht den Spielstand", () => {
    writeSave(createNewSave({ heroName: "Finn" }), storage);
    clearSave(storage);
    expect(loadSave(storage).outcome).toBe("fresh");
  });
});

describe("Export und Import", () => {
  it("überlebt einen Roundtrip", () => {
    const save = createNewSave({ heroName: "Finn" });
    save.hero.xp = 4711;
    const result = importSaveFromJson(exportSaveToJson(save));
    expect(result.outcome).toBe("ok");
    expect(result.save.hero.xp).toBe(4711);
    expect(result.save.hero.name).toBe("Finn");
  });

  it("liefert bei Unsinn einen frischen Spielstand", () => {
    expect(importSaveFromJson("kein json").outcome).toBe("fresh");
    expect(importSaveFromJson("[]").outcome).toBe("fresh");
  });

  it("schreibt lesbares JSON", () => {
    expect(exportSaveToJson(createNewSave())).toContain("\n");
  });
});
