"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { paragraphs } from "@/lib/games/extra-logic";
import { heartPath } from "../../scene/heart";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./flip-book.module.css";

/**
 * Flip book: a little memory book. The cover opens; each page holds a photo
 * with its caption and date; the last page is sealed with wax, and breaking
 * the seal reveals the message. Arrow keys, swipes or the buttons turn pages.
 */
export function FlipBook({ config, text, reduced, media, setHint, onComplete }: ExtraGameProps<"flip-book">) {
  const pages = config.pages;
  const last = pages.length; // the sealed page
  const [page, setPage] = useState(-1); // -1 is the closed cover
  const [turning, setTurning] = useState<{ from: number; dir: 1 | -1; n: number } | null>(null);
  const [broken, setBroken] = useState(false);
  const bookRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<number | null>(null);

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!turning) return;
    const id = setTimeout(() => setTurning(null), reduced ? 0 : 650);
    return () => clearTimeout(id);
  }, [turning, reduced]);

  function turn(dir: 1 | -1) {
    const to = page + dir;
    if (to < -1 || to > last) return;
    setTurning((t) => ({ from: page, dir, n: (t?.n ?? 0) + 1 }));
    setPage(to);
  }

  function breakSeal() {
    if (broken) return;
    setBroken(true);
    onComplete();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowRight") turn(1);
    else if (e.key === "ArrowLeft") turn(-1);
    else return;
    e.preventDefault();
  }

  function face(p: number) {
    if (p === -1) {
      return (
        <div className={styles.cover}>
          <svg viewBox="0 0 40 40" className={styles.coverHeart} aria-hidden="true">
            <path d={heartPath(20, 21, 30)} />
          </svg>
          <p className={styles.coverTitle}>{config.cover.title}</p>
          {config.cover.subtitle && <p className={styles.coverSub}>{config.cover.subtitle}</p>}
        </div>
      );
    }
    if (p === last) {
      return (
        <div className={styles.sealPage}>
          {broken ? (
            <div className={styles.letter} data-testid="flip-message">
              <p className={styles.sealTitle}>{config.seal.title}</p>
              {paragraphs(config.seal.message).map((t, i) => (
                <p key={i} className={styles.sealText}>
                  {t}
                </p>
              ))}
            </div>
          ) : (
            <>
              <p className={styles.sealTitle}>{config.seal.title}</p>
              <button type="button" className={styles.seal} onClick={breakSeal} aria-label={text.flipOpenSeal} data-testid="flip-seal">
                <svg viewBox="0 0 60 60" aria-hidden="true">
                  <path d="M30 4 C 40 2 46 8 52 12 C 58 20 58 28 56 34 C 58 44 50 52 42 54 C 34 58 24 58 18 54 C 8 52 2 44 4 34 C 2 26 4 16 10 12 C 16 6 22 4 30 4 Z" className={styles.wax} />
                  <path d={heartPath(30, 31, 26)} className={styles.waxHeart} />
                </svg>
                <span>{text.flipOpenSeal}</span>
              </button>
            </>
          )}
        </div>
      );
    }
    const photo = pages[p]!;
    const url = media(photo.file);
    return (
      <figure className={styles.page} data-testid="flip-page">
        <div className={styles.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived private media URL */}
          {url ? <img src={url} alt={photo.alt} /> : <span className={styles.blank} />}
          <span className={styles.tape} aria-hidden="true" />
        </div>
        {(photo.caption || photo.date) && (
          <figcaption className={styles.caption}>
            {photo.date && <span className={styles.date}>{photo.date}</span>}
            {photo.caption && <span>{photo.caption}</span>}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className={styles.flip}>
      <div
        ref={bookRef}
        className={styles.book}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={(e: PointerEvent) => (swipe.current = e.clientX)}
        onPointerUp={(e: PointerEvent) => {
          const start = swipe.current;
          swipe.current = null;
          if (start === null || Math.abs(e.clientX - start) < 30) return;
          turn(e.clientX < start ? 1 : -1);
        }}
        data-page={page}
        data-closed={page === -1 || undefined}
        data-testid="flip-book"
      >
        <div className={styles.spine} aria-hidden="true" />
        <div key={`p${page}`} className={styles.sheet}>
          {face(page)}
        </div>
        {turning && (
          <div key={`t${turning.n}`} className={styles.turning} data-dir={turning.dir} aria-hidden="true">
            {face(turning.dir === 1 ? turning.from : page)}
          </div>
        )}
      </div>

      <p className={styles.pageNo} aria-live="polite" data-testid="flip-page-no">
        {page >= 0 && page < last ? fillText(text.flipPage, { n: page + 1, total: pages.length }) : " "}
      </p>

      <div className={shared.bar}>
        {page > -1 && (
          <button type="button" className={shared.secondary} onClick={() => turn(-1)} data-testid="flip-prev">
            ◀ {text.flipPrev}
          </button>
        )}
        {page < last && (
          <button type="button" className={shared.primary} onClick={() => turn(1)} data-testid="flip-next">
            {page === -1 ? text.flipCover : `${text.flipNext} ▶`}
          </button>
        )}
      </div>
    </div>
  );
}
