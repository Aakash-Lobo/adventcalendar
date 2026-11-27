"use client";

import { useEffect, useState } from "react";
import { fillText } from "@/lib/calendar-view";
import type { GameConfig } from "@/lib/contracts/games";
import { hintSwap, isSolved, scrambledTiles, swapTiles } from "@/lib/games/logic";
import { useSignedUrl } from "../media";
import type { GameProps } from "./GameHost";
import { Illustration, ILLUSTRATION_LABEL } from "./Illustration";
import styles from "./games.module.css";

type Config = Extract<GameConfig, { type: "picture" }>;
const SIZE = 3;
const TILES = SIZE * SIZE;

/**
 * Picture puzzle: a 3×3 picture cut into tiles; tap two tiles to swap them.
 * Uses the creator's photo, or an included illustration when there is none.
 * Every arrangement is solvable by swaps.
 */
export function PicturePuzzle({ config, day, text, setHint, onComplete }: GameProps<Config>) {
  const [order, setOrder] = useState(() => scrambledTiles(TILES));
  const [selected, setSelected] = useState<number | null>(null);
  const [flash, setFlash] = useState<number[]>([]);
  const url = useSignedUrl(day, config.photo?.file);
  const solved = isSolved(order);

  useEffect(() => {
    if (!solved) return;
    const id = setTimeout(() => onComplete(), 750);
    return () => clearTimeout(id);
  }, [solved, onComplete]);

  // Hint: move one tile home.
  useEffect(() => {
    const swap = hintSwap(order);
    if (!swap) return setHint(null);
    setHint(() => {
      setOrder((o) => swapTiles(o, swap[0], swap[1]));
      setSelected(null);
      setFlash(swap);
    });
  }, [order, setHint]);

  function pick(slot: number) {
    if (solved) return;
    if (selected === null) return setSelected(slot);
    if (selected === slot) return setSelected(null);
    setOrder((o) => swapTiles(o, selected, slot));
    setFlash([selected, slot]);
    setSelected(null);
  }

  const picture = (viewBox?: string, className = styles.fill) =>
    config.photo ? (
      // Private signed URL: bypass the shared image optimizer and caches.
      // eslint-disable-next-line @next/next/no-img-element
      url ? <img src={url} alt="" className={className} draggable={false} /> : <span className={className} />
    ) : (
      <Illustration id={config.illustration} viewBox={viewBox} className={className} />
    );

  const previewLabel = `${text.picturePreview}: ${config.photo ? config.photo.alt : text[ILLUSTRATION_LABEL[config.illustration]]}`;

  return (
    <div className={styles.picture}>
      <figure className={styles.preview}>
        <span className={styles.previewArt} role="img" aria-label={previewLabel}>
          {picture()}
        </span>
        <figcaption>{text.picturePreview}</figcaption>
      </figure>

      <div className={styles.tiles} data-solved={solved || undefined} data-testid="picture-board">
        {order.map((tile, slot) => {
          const col = tile % SIZE;
          const row = Math.floor(tile / SIZE);
          const third = 100 / SIZE;
          const name = fillText(text.pictureTile, { n: tile + 1 });
          return (
            <button
              key={tile}
              type="button"
              className={styles.tile}
              style={{ gridColumn: (slot % SIZE) + 1, gridRow: Math.floor(slot / SIZE) + 1 }}
              data-slot={slot}
              data-tile={tile}
              data-selected={selected === slot || undefined}
              data-flash={flash.includes(slot) || undefined}
              aria-label={selected === slot ? `${name}, ${text.pictureSelected}` : name}
              aria-pressed={selected === slot}
              onClick={() => pick(slot)}
              onAnimationEnd={() => setFlash((f) => f.filter((s) => s !== slot))}
            >
              {config.photo ? (
                <span
                  className={styles.tileCrop}
                  style={{ left: `${-col * 100}%`, top: `${-row * 100}%` }}
                  aria-hidden="true"
                >
                  {picture()}
                </span>
              ) : (
                <span className={styles.fill} aria-hidden="true">
                  {picture(`${col * third} ${row * third} ${third} ${third}`)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
