"use client";

import { useEffect, useRef, useState } from "react";
import { paragraphs } from "@/lib/games/extra-logic";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./newspaper.module.css";

/** Newspaper: a special edition spins in; funny stories, and a romantic stop-press note tucked inside. */
export function Newspaper({ config, text, reduced, media, setHint, onComplete }: ExtraGameProps<"newspaper">) {
  const [landed, setLanded] = useState(reduced);
  const [straight, setStraight] = useState(false);
  const [open, setOpen] = useState(false);
  const opened = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const insertRef = useRef<HTMLButtonElement>(null);
  const photo = config.photo ? media(config.photo.file) : null;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  function openInsert() {
    setOpen(true);
    if (!opened.current) {
      opened.current = true;
      onComplete();
    }
  }

  function closeInsert() {
    setOpen(false);
    insertRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className={styles.newspaper}>
      <div className={styles.stage}>
        <article
          className={styles.paper}
          data-landed={landed || undefined}
          data-straight={straight || undefined}
          data-testid="newspaper"
          onAnimationEnd={(e) => e.target === e.currentTarget && setLanded(true)}
          onPointerDown={() => landed && setStraight(true)}
          inert={!landed}
        >
          <header className={styles.masthead}>
            <p className={styles.name}>{config.masthead}</p>
            <p className={styles.info}>
              <span>{config.edition}</span>
              {config.date && <span>{config.date}</span>}
              <span>{config.price}</span>
            </p>
          </header>

          <h4 className={styles.headline}>{config.headline}</h4>
          {config.subhead && <p className={styles.subhead}>{config.subhead}</p>}

          <div className={styles.columns}>
            {config.photo && (
              <figure className={styles.photo}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived private media URL */}
                {photo ? <img src={photo} alt={config.photo.alt} /> : <span className={styles.photoBlank} />}
                {config.photo.caption && <figcaption>{config.photo.caption}</figcaption>}
              </figure>
            )}
            {config.articles.map((a, i) => (
              <section key={i} className={styles.article}>
                <h5>{a.headline}</h5>
                {paragraphs(a.body).map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </section>
            ))}
          </div>

          <button
            ref={insertRef}
            type="button"
            className={styles.insert}
            onClick={openInsert}
            aria-expanded={open}
            aria-label={text.newsOpenInsert}
            data-testid="news-insert"
          >
            <span className={styles.insertTab}>{config.stopPress.title}</span>
          </button>
        </article>

        {open && (
          <div className={styles.note} role="dialog" aria-label={config.stopPress.title} data-testid="news-note">
            <p className={styles.noteTitle}>{config.stopPress.title}</p>
            {paragraphs(config.stopPress.message).map((p, i) => (
              <p key={i} className={styles.noteText}>
                {p}
              </p>
            ))}
            <button ref={closeRef} type="button" className={shared.secondary} onClick={closeInsert}>
              {text.newsCloseInsert}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
