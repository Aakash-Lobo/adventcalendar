import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EXTRA_GAME_TYPES, extraGameConfigSchema, extraText } from "@/lib/contracts/extra-games";
import { validateExtraGamesDir } from "@/lib/content/extra-games-load";

const FIXTURES = path.join(process.cwd(), "content", "extra-games", "fixtures");
const TEMPLATES = path.join(process.cwd(), "content", "extra-games", "templates");

const fieldsOf = (input: unknown) => {
  const r = extraGameConfigSchema.safeParse(input);
  return r.success ? [] : [...new Set(r.error.issues.map((i) => i.path.join(".")))];
};

function tempDir(files: Record<string, string>, media: string[] = []) {
  const dir = mkdtempSync(path.join(tmpdir(), "extra-games-"));
  for (const [name, body] of Object.entries(files)) writeFileSync(path.join(dir, name), body);
  if (media.length) {
    mkdirSync(path.join(dir, "media"));
    for (const m of media) writeFileSync(path.join(dir, "media", m), "x");
  }
  return dir;
}

describe("extra-game fixtures", () => {
  it("are valid and cover all six types exactly once", () => {
    const result = validateExtraGamesDir(FIXTURES);
    expect(result.issues).toEqual([]);
    expect(result.games.map((g) => g.config.type).sort()).toEqual([...EXTRA_GAME_TYPES].sort());
  });

  it("have a template for every type", () => {
    expect(readdirSync(TEMPLATES).sort()).toEqual(EXTRA_GAME_TYPES.map((t) => `${t}.yaml`).sort());
  });
});

describe("extra-game schemas", () => {
  it("fill in defaults", () => {
    const c = extraGameConfigSchema.parse({ type: "loves-me" });
    expect(c).toMatchObject({ petals: 9, lovesMe: "Loves me…", final: "Loves me!" });
    expect(extraGameConfigSchema.parse({ type: "love-calculator" })).toMatchObject({ score: 100 });
  });

  it("reject bad values with the field path", () => {
    expect(fieldsOf({ type: "loves-me", petals: 3 })).toEqual(["petals"]);
    expect(fieldsOf({ type: "loves-me", petals: 20 })).toEqual(["petals"]);
    const photo = (file: string) => ({ file, alt: "x" });
    expect(fieldsOf({ type: "photo-memory", pairs: [] })).toEqual(["pairs"]);
    expect(fieldsOf({ type: "photo-memory", pairs: ["a.png", "b.png", "c.png", "d.png"] })).toEqual(["pairs.0", "pairs.1", "pairs.2", "pairs.3"]);
    expect(fieldsOf({ type: "photo-memory", pairs: ["a", "b", "c", "a"].map((f) => photo(`${f}.png`)) })).toEqual(["pairs"]);
    expect(fieldsOf({ type: "photo-memory", pairs: ["a", "b", "c", "d.gif"].map((f) => photo(`${f}.png`.replace(".gif.png", ".gif"))) })).toEqual(["pairs.3.file"]);
    expect(fieldsOf({ type: "jigsaw", photo: { file: "a.png", alt: "x" }, cols: 1, rows: 9 })).toEqual(["cols", "rows"]);
    expect(fieldsOf({ type: "jigsaw", photo: { file: "../secret.png", alt: "x" } })).toEqual(["photo.file"]);
    expect(fieldsOf({ type: "cassette" })).toEqual(["audio"]);
    expect(fieldsOf({ type: "cassette", audio: { file: "song.exe", label: "x" } })).toEqual(["audio.file"]);
    expect(fieldsOf({ type: "letter", body: "  " })).toEqual(["body"]);
    expect(fieldsOf({ type: "loves-me", text: { nope: "x" } })).toEqual(["text"]);
    expect(fieldsOf({ type: "loves-me", surprise: true })).toEqual([""]);
    expect(fieldsOf({ type: "tetris" })).toEqual(["type"]);
  });

  it("let any text key be overridden", () => {
    const c = extraGameConfigSchema.parse({ type: "letter", body: "Hi", text: { letterOpen: "Öffnen" } });
    expect(extraText(c.text).letterOpen).toBe("Öffnen");
    expect(extraText(c.text).letterClose).toBe("Fold it back");
  });
});

describe("extra-game folder validation", () => {
  it("reports missing media, placeholders, bad YAML, and bad file names per file", () => {
    const dir = tempDir({
      "01-tape.yaml": "type: cassette\naudio: { file: gone.mp3, label: Song }\n",
      "02-letter.yaml": 'type: letter\nbody: "[[First paragraph]]"\n',
      "03-broken.yaml": "type: [unclosed\n",
      "Bad Name.yaml": "type: loves-me\n",
      "04-ok.yaml": "type: loves-me\n",
    });
    const result = validateExtraGamesDir(dir);
    expect(result.ok).toBe(false);
    expect(result.games.map((g) => g.id)).toEqual(["04-ok"]);
    const byFile = Object.fromEntries(result.issues.map((i) => [i.file, i]));
    expect(byFile["01-tape.yaml"]).toMatchObject({ field: "audio.file", message: "Missing media file media/gone.mp3" });
    expect(byFile["02-letter.yaml"]?.message).toMatch(/placeholder/);
    expect(byFile["03-broken.yaml"]?.message).toMatch(/YAML/);
    expect(byFile["Bad Name.yaml"]?.message).toMatch(/lowercase/);
  });

  it("names the missing memory photo", () => {
    const pairs = ["a", "b", "c", "d"].map((f) => `  - { file: ${f}.png, alt: ${f} }`).join("\n");
    const dir = tempDir({ "01-memory.yaml": `type: photo-memory\npairs:\n${pairs}\n` }, ["a.png", "b.png", "d.png"]);
    expect(validateExtraGamesDir(dir).issues).toEqual([
      { file: "01-memory.yaml", field: "pairs.2.file", message: "Missing media file media/c.png" },
    ]);
  });

  it("accepts media that exists", () => {
    const dir = tempDir({ "01-tape.yaml": "type: cassette\naudio: { file: song.mp3, label: Song }\n" }, ["song.mp3"]);
    expect(validateExtraGamesDir(dir).ok).toBe(true);
  });
});
