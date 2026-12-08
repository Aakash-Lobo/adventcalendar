import type { ReactNode } from "react";
import type { AnyFindItem, FindSceneName } from "@/lib/contracts/extra-games-new";
import { BACKDROP, FIND_INFO, ROOM_H, ROOM_W, THINGS, type Thing } from "./bedroom";
import { XMAS_BACKDROP, XMAS_H, XMAS_INFO, XMAS_THINGS, XMAS_W } from "./christmas-room";

export type FindScene = {
  w: number;
  h: number;
  backdrop: ReactNode;
  things: Thing[];
  info: Partial<Record<AnyFindItem, { name: string; found: string; clue: string }>>;
  /** A tap this close (in scene units) to something on the list counts, even if it lands just beside it. */
  near: number;
  /** How far each zoom step enlarges the scene (1 is unzoomed). */
  zooms: number[];
  label: "findScene" | "findSceneChristmas";
};

export const SCENES: Record<FindSceneName, FindScene> = {
  bedroom: { w: ROOM_W, h: ROOM_H, backdrop: BACKDROP, things: THINGS, info: FIND_INFO, near: 7, zooms: [1, 2.2], label: "findScene" },
  christmas: { w: XMAS_W, h: XMAS_H, backdrop: XMAS_BACKDROP, things: XMAS_THINGS, info: XMAS_INFO, near: 4, zooms: [1, 2, 3], label: "findSceneChristmas" },
};
