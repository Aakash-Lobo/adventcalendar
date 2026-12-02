"use client";

import { useEffect, useRef, useState } from "react";
import { formatTime, reelRadii } from "@/lib/games/extra-logic";
import { sceneAudio } from "../../scene/audio";
import { Drawing } from "./Drawing";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./extra-games.module.css";

type Status = "stopped" | "playing" | "paused" | "ended";

const REEL_MAX = 28;
const SPOKES = [0, 60, 120, 180, 240, 300];
/** Seconds of fade-out before a shortened tape stops. */
const FADE = 4;

/** Cassette: a retro tape player for one recording. Sound only starts when Play is pressed. */
export function Cassette({ config, text, media, setHint, onComplete }: ExtraGameProps<"cassette">) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<Status>("stopped");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const url = media(config.audio.file);
  const limit = config.seconds;
  // Set when a shortened tape reaches its end, so that pause is not shown as "Paused".
  const cutRef = useRef(false);

  useEffect(() => setHint(null), [setHint]);
  // The length may already be known before React listens for it; never keep
  // playing after the game is closed or replayed.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) setDuration(audio.duration);
    return () => audio?.pause();
  }, []);

  // The calendar's background music fades out while the tape plays.
  useEffect(() => sceneAudio.setYielded(status === "playing"), [status]);
  useEffect(() => () => sceneAudio.setYielded(false), []);

  const length = limit && duration > 0 ? Math.min(limit, duration) : duration;
  const progress = length > 0 ? Math.min(1, time / length) : 0;
  const reels = reelRadii(progress);

  async function play() {
    const audio = audioRef.current;
    if (!audio) return;
    if (status === "ended") audio.currentTime = 0;
    cutRef.current = false;
    audio.volume = 1;
    try {
      await audio.play();
    } catch {
      setStatus("paused");
    }
  }

  function pause() {
    audioRef.current?.pause();
  }

  function stop() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setTime(0);
    setStatus("stopped");
  }

  function rewind() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, audio.currentTime - 10);
    setTime(audio.currentTime);
  }

  const label = {
    stopped: text.cassetteStopped,
    playing: text.cassettePlaying,
    paused: text.cassettePaused,
    ended: text.cassetteFinished,
  }[status];

  return (
    <div className={styles.cassette} data-status={status}>
      <audio
        ref={audioRef}
        src={url ?? undefined}
        preload="metadata"
        aria-label={config.audio.label}
        onPlay={() => setStatus("playing")}
        onPause={(e) => {
          if (!e.currentTarget.ended && !cutRef.current) setStatus((s) => (s === "stopped" ? s : "paused"));
        }}
        onEnded={() => {
          setStatus("ended");
          onComplete();
        }}
        onTimeUpdate={(e) => {
          const audio = e.currentTarget;
          setTime(audio.currentTime);
          if (Number.isFinite(audio.duration)) setDuration(audio.duration);
          if (!limit || cutRef.current) return;
          audio.volume = Math.min(1, Math.max(0, (limit - audio.currentTime) / FADE));
          if (audio.currentTime >= limit) {
            cutRef.current = true;
            audio.pause();
            setTime(limit);
            setStatus("ended");
            onComplete();
          }
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
      />

      <div className={styles.walkman}>
        <div className={styles.tape}>
          <p className={styles.tapeLabel}>
            {config.side && <span className={styles.tapeSide}>{config.side}</span>}
            {config.tapeLabel}
          </p>
          <svg viewBox="0 0 200 76" className={styles.reels} aria-hidden="true">
            <rect x="34" y="6" width="132" height="64" rx="32" className={styles.reelWindow} />
            <path d={`M ${60 - reels.left * REEL_MAX} 38 L 60 ${38 + reels.left * REEL_MAX} L 140 ${38 + reels.right * REEL_MAX}`} className={styles.tapeRun} />
            {[
              { cx: 60, r: reels.left },
              { cx: 140, r: reels.right },
            ].map(({ cx, r }) => (
              <g key={cx} transform={`translate(${cx} 38)`}>
                <circle r={r * REEL_MAX} className={styles.reelTape} />
                <g className={styles.reelHub}>
                  <circle r="10" className={styles.reelHubRing} />
                  {SPOKES.map((a) => (
                    <rect key={a} x="-1.4" y="-9" width="2.8" height="4" transform={`rotate(${a})`} className={styles.reelSpoke} />
                  ))}
                </g>
              </g>
            ))}
          </svg>
        </div>

        <div className={styles.counter}>
          <span data-testid="cassette-state" data-state={status} aria-live="polite">
            {label}
          </span>
          <span>
            {formatTime(Math.min(time, length || time))} / {formatTime(length)}
          </span>
        </div>
        <div className={styles.tapeProgress} aria-hidden="true">
          <span style={{ width: `${progress * 100}%` }} />
        </div>

        <div className={styles.keys}>
          <button type="button" className={styles.key} onClick={rewind} aria-label={text.cassetteRewind} data-testid="cassette-rewind">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6 3 12l8 6zM21 6l-8 6 8 6z" /></svg>
          </button>
          <button
            type="button"
            className={styles.key}
            onClick={play}
            aria-label={text.cassettePlay}
            aria-pressed={status === "playing"}
            disabled={!url}
            data-testid="cassette-play"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z" /></svg>
          </button>
          <button
            type="button"
            className={styles.key}
            onClick={pause}
            aria-label={text.cassettePause}
            aria-pressed={status === "paused"}
            data-testid="cassette-pause"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
          </button>
          <button type="button" className={styles.key} onClick={stop} aria-label={text.cassetteStop} data-testid="cassette-stop">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z" /></svg>
          </button>
        </div>
      </div>

      {config.drawing && <Drawing id={config.drawing} className={styles.cassetteDrawing} />}
      {config.note && <p className={styles.cassetteNote}>{config.note}</p>}
    </div>
  );
}
