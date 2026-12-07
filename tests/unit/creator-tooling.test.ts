import { copyFileSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { personalize, uiText } from "@/lib/calendar-view";
import { unlockInstant, validateContentDir, zonedInstant } from "@/lib/content/load";
import { parseInline, parseMarkdown } from "@/lib/content/markdown";
import { parseSimulatedNow, previewCalendarId, publishContent } from "../../scripts/lib/publish";

const FIXTURES = path.resolve("content/fixtures");
const TEMPLATES = path.resolve("content/templates");
const ACTIVITIES = path.join(TEMPLATES, "activities");
const EXAMPLE = path.resolve("content/examples/second-couple");

let tmp: string | undefined;
afterEach(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
  tmp = undefined;
});

function copyOf(dir: string): string {
  tmp = mkdtempSync(path.join(tmpdir(), "advent-creator-"));
  cpSync(dir, tmp, { recursive: true });
  return tmp;
}

function edit(dir: string, rel: string, change: (s: string) => string) {
  const p = path.join(dir, rel);
  writeFileSync(p, change(readFileSync(p, "utf8")));
}

/** Put an activity template into a blank template folder as day 5. */
function withActivity(name: string): string {
  const dir = copyOf(TEMPLATES);
  copyFileSync(path.join(ACTIVITIES, name), path.join(dir, "days/05.md"));
  edit(dir, "days/05.md", (s) => s.replace(/^day: \d+/m, "day: 5").replace(/^id: day-\d+/m, "id: day-05"));
  return dir;
}

describe("draft and ready rules", () => {
  it("an unfinished draft game is a warning, and the rest of the calendar still validates", () => {
    const dir = copyOf(FIXTURES);
    edit(dir, "days/22.md", (s) =>
      s.replace("status: draft", "status: draft\ngame:\n  type: trivia\n  questions:\n    - question: \"Only one so far\"\n      options: [\"A\", \"B\"]\n      answer: 0"),
    );
    const r = validateContentDir(dir);
    expect(r.ok).toBe(true);
    expect(r.warnings).toContainEqual(expect.objectContaining({ file: "days/22.md", day: 22, field: "game.questions" }));
    if (r.ok) expect(r.content.days.find((d) => d.day === 22)?.game).toBeUndefined();
  });

  it("the same unfinished game on a ready day is an error", () => {
    const dir = copyOf(FIXTURES);
    edit(dir, "days/08.md", (s) => s.replace(/  questions:[\s\S]*?\n---/, "  questions: []\n---"));
    const r = validateContentDir(dir);
    expect(r.ok).toBe(false);
    expect(r.issues).toContainEqual(expect.objectContaining({ file: "days/08.md", day: 8, field: "game.questions" }));
  });

  it("missing media is a warning on a draft day and an error on a ready day", () => {
    const dir = copyOf(FIXTURES);
    edit(dir, "days/03.md", (s) => s.replace("status: ready", "status: draft").replace("fixture-photo-b.png", "not-there.png"));
    const draft = validateContentDir(dir);
    expect(draft.ok).toBe(true);
    expect(draft.warnings).toContainEqual(expect.objectContaining({ day: 3, field: "media.photo.file" }));

    edit(dir, "days/03.md", (s) => s.replace("status: draft", "status: ready"));
    const ready = validateContentDir(dir);
    expect(ready.ok).toBe(false);
    expect(ready.issues).toContainEqual(expect.objectContaining({ day: 3, field: "media.photo.file" }));
  });

  it("one ready day validates while every later day is still a blank draft", () => {
    const dir = copyOf(TEMPLATES);
    edit(dir, "days/01.md", (s) => s.replace("status: draft", "status: ready").concat("A finished first message.\n"));
    const r = validateContentDir(dir);
    expect(r.issues).toEqual([]);
    if (r.ok) expect(r.content.days.filter((d) => d.status === "ready").map((d) => d.day)).toEqual([1]);
  });

  it("duplicate day numbers fail the whole folder even when both days are drafts", () => {
    const dir = copyOf(TEMPLATES);
    edit(dir, "days/09.md", (s) => s.replace("day: 9", "day: 8"));
    const r = validateContentDir(dir);
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.message.startsWith("Duplicate day number"))).toBe(true);
  });

  it("warns about drafts that unlock within 48 hours or have already unlocked", () => {
    const now = new Date("2026-12-04T12:00:00Z");
    const r = validateContentDir(TEMPLATES, { now });
    const soon = r.warnings.filter((w) => w.field === "status").map((w) => w.day);
    expect(soon).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r.warnings.find((w) => w.day === 4)?.message).toMatch(/Already unlocked/);
    expect(r.warnings.find((w) => w.day === 6)?.message).toMatch(/within 48 hours/);
  });

  it("warns that HTML in a message is shown as text", () => {
    const dir = copyOf(FIXTURES);
    edit(dir, "days/01.md", (s) => s + "\n<script>alert(1)</script>\n");
    const r = validateContentDir(dir);
    expect(r.ok).toBe(true);
    expect(r.warnings).toContainEqual(expect.objectContaining({ day: 1, field: "message" }));
  });
});

describe("activity templates", () => {
  const templates = readdirSync(ACTIVITIES).filter((f) => f.endsWith(".md") && f !== "README.md");

  it("cover every game type and the message variants", () => {
    expect(templates.sort()).toEqual(
      [
        "bouquet-game", "cassette-game", "constellations-game", "crossword-game", "decode-thoughts-game",
        "escape-room-game", "find-it-game", "flip-book-game", "fortune-cookies-game", "guess-word-game", "hidden",
        "jigsaw-game", "letter-game", "letter", "love-calculator-game", "love-quiz-game", "loves-me-game", "maze-game",
        "memory", "message-audio", "message-photo", "message", "newspaper-game", "password-vault-game",
        "photo-memory-game", "picture", "spin-wheel-game", "tarot-game", "tree", "trivia", "whack-a-mole-game",
        "wish-stars-game", "word-search-game", "word",
      ]
        .map((n) => `${n}.md`)
        .sort(),
    );
  });

  it.each(templates)("%s is accepted as an unfinished draft", (name) => {
    const r = validateContentDir(withActivity(name));
    expect(r.issues).toEqual([]);
  });

  it.each(templates)("%s cannot be published as ready with its [[placeholders]]", (name) => {
    const dir = withActivity(name);
    edit(dir, "days/05.md", (s) => s.replace("status: draft", "status: ready"));
    const r = validateContentDir(dir);
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.day === 5)).toBe(true);
  });

  it("a filled-in trivia template is accepted as ready", () => {
    const dir = withActivity("trivia.md");
    edit(dir, "days/05.md", (s) =>
      s
        .replace("status: draft", "status: ready")
        .replace(/^title: .*\n/m, "")
        .replace(/"\[\[([^\]]*)\]\]"/g, '"$1"')
        .replace(/^\[\[(.*)\]\]$/m, "$1"),
    );
    const r = validateContentDir(dir);
    expect(r.issues).toEqual([]);
    if (r.ok) expect(r.content.days[4]?.game?.type).toBe("trivia");
  });
});

describe("second fictional couple", () => {
  it("personalizes everything through settings, Markdown, and media only", () => {
    const r = validateContentDir(EXAMPLE);
    expect(r.issues).toEqual([]);
    if (!r.ok) return;
    const { settings, days } = r.content;
    expect(settings).toMatchObject({ timezone: "America/Toronto", language: "en-CA", appearance: { theme: "midnight-gold" } });
    expect(settings.text.waitForGift).toContain("[Example]");
    expect(new Set(days.flatMap((d) => (d.game ? [d.game.type] : []))).size).toBe(6);
    for (const day of days.filter((d) => d.status === "ready")) expect(day.message).toContain("[Example]");
  });
});

describe("couple names", () => {
  const names = { recipient: "Mira", creator: "Teo" };

  it("fill {recipient} and {creator} in the title and interface text, leaving other placeholders", () => {
    expect(personalize("{recipient} & {creator}'s Advent", names)).toBe("Mira & Teo's Advent");
    const text = uiText({ openedProgress: "{recipient} has opened {opened} of {total}" }, names);
    expect(text.openedProgress).toBe("Mira has opened {opened} of {total}");
    expect(text.openToday).toBe("Open today");
  });

  it("are used by the second couple's settings", () => {
    const r = validateContentDir(EXAMPLE);
    if (!r.ok) throw new Error("example invalid");
    const { settings } = r.content;
    expect(personalize(settings.title, settings.names)).toBe("[Example] Mira & Teo's Advent");
    expect(uiText(settings.text, settings.names).waitForGift).toBe("[Example] Teo is still wrapping this one. Check back soon!");
  });
});

describe("unlock times", () => {
  it("are local midnight in the calendar's timezone", () => {
    expect(unlockInstant(2026, 1, "Europe/Budapest").toISOString()).toBe("2026-11-30T23:00:00.000Z");
    expect(unlockInstant(2026, 24, "America/Toronto").toISOString()).toBe("2026-12-24T05:00:00.000Z");
    expect(unlockInstant(2026, 1, "Asia/Kolkata").toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(zonedInstant("Europe/Budapest", 2026, 7, 1, 12).toISOString()).toBe("2026-07-01T10:00:00.000Z");
  });
});

describe("preview helpers", () => {
  it("names a separate preview calendar within the id length limit", () => {
    expect(previewCalendarId("our-calendar-2026")).toBe("our-calendar-2026-preview");
    const long = previewCalendarId("a".repeat(63));
    expect(long).toHaveLength(63);
    expect(long.endsWith("-preview")).toBe(true);
  });

  it("simulates noon on a December day, or an exact local time", () => {
    expect(parseSimulatedNow({ day: "8" }, 2026, "Europe/Budapest")?.toISOString()).toBe("2026-12-08T11:00:00.000Z");
    expect(parseSimulatedNow({ date: "2026-12-08T23:59" }, 2026, "Europe/Budapest")?.toISOString()).toBe(
      "2026-12-08T22:59:00.000Z",
    );
    expect(parseSimulatedNow({}, 2026, "Europe/Budapest")).toBeUndefined();
    expect(() => parseSimulatedNow({ date: "8 December" }, 2026, "Europe/Budapest")).toThrow(/--date/);
  });
});

describe("safe Markdown subset", () => {
  it("splits paragraphs and keeps single line breaks", () => {
    expect(parseMarkdown("One\ntwo\n\nThree")).toEqual([
      { type: "p", children: ["One", { type: "br" }, "two"] },
      { type: "p", children: ["Three"] },
    ]);
  });

  it("renders bold and italic, but not underscores inside words", () => {
    expect(parseInline("a **bold** and *soft* _word_ in snake_case_name")).toEqual([
      "a ",
      { type: "strong", children: ["bold"] },
      " and ",
      { type: "em", children: ["soft"] },
      " ",
      { type: "em", children: ["word"] },
      " in snake_case_name",
    ]);
    expect(parseInline("2 * 3 * 4 and \\*literal\\*")).toEqual(["2 * 3 * 4 and *literal*"]);
  });

  it("supports headings, lists, quotes, and dividers", () => {
    expect(parseMarkdown("# Title\n- a\n- b\n\n1. one\n2. two\n\n> quoted\n\n---")).toEqual([
      { type: "heading", level: 3, children: ["Title"] },
      { type: "ul", items: [["a"], ["b"]] },
      { type: "ol", items: [["one"], ["two"]] },
      { type: "quote", children: ["quoted"] },
      { type: "hr" },
    ]);
  });

  it("keeps HTML, links, and images as plain text", () => {
    const blocks = parseMarkdown('<img src=x onerror="alert(1)"> [link](javascript:alert(1)) ![i](x.png)');
    expect(blocks).toEqual([
      { type: "p", children: ['<img src=x onerror="alert(1)"> [link](javascript:alert(1)) ![i](x.png)'] },
    ]);
  });
});

describe("what publishing sends", () => {
  /** A stand-in for the admin client that records every call. */
  function recorder() {
    const calls: { fn: string; args: Record<string, unknown> }[] = [];
    const uploads: string[] = [];
    const client = {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push({ fn, args });
        return { data: fn === "admin_day_statuses" ? [] : null, error: null };
      },
      storage: {
        from: () => ({
          upload: async (name: string) => {
            uploads.push(name);
            return { error: null };
          },
          remove: async () => {
            throw new Error("publishing must never delete media");
          },
        }),
      },
    };
    return { client: client as unknown as Parameters<typeof publishContent>[0], calls, uploads };
  }

  it("sends ready days in full and drafts as empty placeholders, uploading only ready media", async () => {
    const { client, calls, uploads } = recorder();
    const result = await publishContent(client, EXAMPLE);
    expect(result.ready).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    const days = calls.filter((c) => c.fn === "admin_upsert_day").map((c) => c.args);
    expect(days).toHaveLength(24);
    expect(days.find((d) => d.p_day === 1)).toMatchObject({ p_status: "ready", p_message: expect.stringContaining("[Example]") });
    // Day 24 has draft text locally; none of it leaves the computer.
    expect(days.find((d) => d.p_day === 24)).toEqual({
      p_calendar_id: "example-second-couple-2026",
      p_id: "day-24",
      p_day: 24,
      p_status: "draft",
      p_title: null,
      p_message: "",
      p_media: null,
      p_game: null,
    });
    expect(uploads.sort()).toEqual([
      "example-second-couple-2026/day-02/example-rings.png",
      "example-second-couple-2026/day-04/example-rings.png",
      "example-second-couple-2026/day-04/example-stripes.png",
      "example-second-couple-2026/day-06/example-stripes.png",
      "example-second-couple-2026/day-09/example-chime.mp3",
    ]);
  });

  it("a dry run reads but writes nothing", async () => {
    const { client, calls, uploads } = recorder();
    await publishContent(client, EXAMPLE, { dryRun: true });
    expect(calls.map((c) => c.fn)).toEqual(["admin_day_statuses"]);
    expect(uploads).toEqual([]);
  });
});
