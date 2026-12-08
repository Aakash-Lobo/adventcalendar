import { describe, expect, it } from "vitest";
import { SCENES } from "@/app/calendar/extra-games/find-scenes";
import { CHRISTMAS_FIND_ITEMS, FIND_ITEMS } from "@/lib/contracts/extra-games-new";
import { extraGameConfigSchema } from "@/lib/contracts/extra-games";

describe("find-it scenes", () => {
  for (const [name, items] of [
    ["bedroom", FIND_ITEMS],
    ["christmas", CHRISTMAS_FIND_ITEMS],
  ] as const) {
    it(`${name}: every listable thing is drawn exactly once, with a name, a found line and a clue`, () => {
      const scene = SCENES[name];
      const ids = scene.things.map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const item of items) {
        expect(scene.things.filter((t) => t.find === item), item).toHaveLength(1);
        expect(scene.info[item], item).toMatchObject({ name: expect.any(String), found: expect.any(String), clue: expect.any(String) });
      }
      for (const t of scene.things) {
        expect(t.x, t.id).toBeGreaterThanOrEqual(0);
        expect(t.x, t.id).toBeLessThanOrEqual(scene.w);
        expect(t.y, t.id).toBeGreaterThanOrEqual(0);
        expect(t.y, t.id).toBeLessThanOrEqual(scene.h);
        if (!t.find) expect(t.line, t.id).toBeTruthy();
      }
    });
  }

  it("christmas is dense: well over a hundred things, with far more look-alikes than things to find", () => {
    const things = SCENES.christmas.things;
    expect(things.length).toBeGreaterThanOrEqual(150);
    expect(things.filter((t) => !t.find && !t.free).length).toBeGreaterThanOrEqual(3 * CHRISTMAS_FIND_ITEMS.length);
  });

  it("checks that the list suits the scene", () => {
    const issues = (input: unknown) => {
      const r = extraGameConfigSchema.safeParse(input);
      return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
    };
    const list = (...items: string[]) => items.map((item) => ({ item }));
    expect(extraGameConfigSchema.parse({ type: "find-it", items: list("teddy", "rose", "cat", "key") })).toMatchObject({ scene: "bedroom" });
    expect(issues({ type: "find-it", items: list("teddy", "rose", "cat", "mistletoe") })).toEqual(["items.3.item"]);
    expect(issues({ type: "find-it", scene: "christmas", items: list("teddy", "rose", "cat", "key") })).toEqual(["items"]);
    expect(issues({ type: "find-it", scene: "christmas", items: list("teddy", "rose", "cat", "key", "mistletoe", "lipstick") })).toEqual(["items.5.item"]);
    expect(issues({ type: "find-it", scene: "christmas", items: list(...CHRISTMAS_FIND_ITEMS.slice(0, 15)) })).toEqual([]);
  });
});
