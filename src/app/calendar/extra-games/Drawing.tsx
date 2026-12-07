import type { LetterDrawing } from "@/lib/contracts/games";
import styles from "./extra-games.module.css";

/** A built-in line drawing, in the surrounding ink colour. */
export function Drawing({ id, className }: { id: LetterDrawing; className?: string }) {
  if (id === "cow") return <CowDrawing className={className} />;
  if (id === "capybara") return <CapybaraDrawing className={className} />;
  return <SweaterDrawing className={className} />;
}

/** A cute cow, drawn in the letter's ink. Paper-filled shapes hide the lines behind them. */
function CowDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 140 96" role="img" aria-label="A drawing of a cow" data-testid="letter-drawing">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* tail */}
        <path d="M113 46c9 2 11 10 9 19" />
        <path className={styles.ink} d="M122 64c-3 1-4 5-1 7 3 1 5-2 4-5z" />
        {/* legs, behind the body */}
        <rect className={styles.paper} x="52" y="62" width="9" height="22" rx="3.5" />
        <rect className={styles.paper} x="66" y="62" width="9" height="20" rx="3.5" />
        <rect className={styles.paper} x="90" y="62" width="9" height="20" rx="3.5" />
        <rect className={styles.paper} x="103" y="62" width="9" height="22" rx="3.5" />
        <path d="M52 79h9M66 77h9M90 77h9M103 79h9" />
        {/* body and spots */}
        <rect className={styles.paper} x="44" y="36" width="72" height="34" rx="16" />
        <path className={styles.spot} d="M78 37c-2 6 3 10 9 9 6-1 8-6 6-9" />
        <path className={styles.spot} d="M98 54c-5-1-9 3-7 8 1 4 6 6 10 4" />
        <path className={styles.spot} d="M62 56c-4 0-5 5-2 7 3 2 7 0 6-4" />
        {/* horns and ears, behind the head */}
        <path d="M31 25c-3-4-2-9 2-11M49 25c3-4 2-9-2-11" />
        <ellipse className={styles.paper} cx="22" cy="33" rx="8" ry="4.2" transform="rotate(-24 22 33)" />
        <ellipse className={styles.paper} cx="58" cy="33" rx="8" ry="4.2" transform="rotate(24 58 33)" />
        {/* head, snout, face */}
        <ellipse className={styles.paper} cx="40" cy="39" rx="16" ry="15" />
        <ellipse className={styles.paper} cx="40" cy="51" rx="13" ry="8" />
        <path className={styles.ink} d="M34.5 50.5a1.6 2 0 1 0 0.1 0zM45.5 50.5a1.6 2 0 1 0 0.1 0z" />
        <circle className={styles.ink} cx="33.5" cy="37" r="2" />
        <circle className={styles.ink} cx="46.5" cy="37" r="2" />
        <path d="M37 56.5q3 2 6 0" />
        {/* a small heart */}
        <path className={styles.ink} d="M70 18c-1.2-2-4.2-1.2-4.2 1 0 1.8 2.3 3.2 4.2 4.8 1.9-1.6 4.2-3 4.2-4.8 0-2.2-3-3-4.2-1z" />
      </g>
    </svg>
  );
}

/** A cosy knitted sweater with a heart on the front. */
function SweaterDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 96" role="img" aria-label="A drawing of a sweater" data-testid="drawing-sweater">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* sleeves and cuffs, behind the body */}
        <path className={styles.paper} d="M38 20 17 33Q11 48 11 68h14q1-14 9-24z" />
        <path className={styles.paper} d="M82 20 103 33q6 15 6 35H95q-1-14-9-24z" />
        <rect className={styles.paper} x="10" y="66" width="16" height="10" rx="3" />
        <rect className={styles.paper} x="94" y="66" width="16" height="10" rx="3" />
        <path d="M14.5 68.5v5M18 68.5v5M21.5 68.5v5M98.5 68.5v5M102 68.5v5M105.5 68.5v5" strokeWidth="1.4" />
        {/* body and ribbed hem */}
        <path className={styles.paper} d="M36 20q8-4 14-5 10 9 20 0 6 1 14 5l2 24v36H34V44z" />
        <rect className={styles.paper} x="32" y="78" width="56" height="11" rx="3" />
        <path d="M38 81v5M43 81v5M48 81v5M53 81v5M58 81v5M63 81v5M68 81v5M73 81v5M78 81v5M83 81v5" strokeWidth="1.4" />
        {/* collar */}
        <path className={styles.paper} d="M49 14.5q11 15 22 0-11 6-22 0z" />
        {/* knitted bands */}
        <path className={styles.spot} d="M36 30h48v6H36z" stroke="none" />
        <path d="M38 69l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3" strokeWidth="1.6" />
        {/* a heart on the front */}
        <path className={styles.ink} d="M60 47c-2.4-4-8.4-2.4-8.4 2 0 3.6 4.6 6.4 8.4 9.6 3.8-3.2 8.4-6 8.4-9.6 0-4.4-6-6-8.4-2z" />
      </g>
    </svg>
  );
}

/** A round little capybara, fast asleep and drooling, with a banana sliding off its head. Drawn from the creator's own doodle, so it keeps the doodle's dark outline and colours instead of the letter's ink. */
function CapybaraDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 84 98" role="img" aria-label="A drawing of a sleepy capybara with a banana on its head" data-testid="drawing-capybara">
      <g stroke="#2b1d14" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {/* body, arms and feet, behind the head */}
        <path fill="#c4844a" d="M25 68 20 75q-2.5 5 2 6.5l3.5-1L26.5 91q.5 3 4 3h23q3.5 0 4-3l1-10.5 3.5 1q4.5-1.5 2-6.5L59 68z" />
        <path fill="#8e4a2a" stroke="none" d="M20.5 77.5q-.5 3 2 4l2.5-.8-.5-3.7zM63.5 77.5q.5 3-2 4l-2.5-.8.5-3.7zM29 91.5q2-3 5-1v3.5h-4zM55 91.5q-2-3-5-1v3.5h4z" />
        <path d="M40.5 82.5l3 3M43.5 82.5l-3 3" stroke="#8e4a2a" strokeWidth="1.3" />
        {/* ears, behind the head */}
        <path fill="#c4844a" d="M15 30q-2-7 4-8.5 5-1 7 4z" />
        <path fill="#c4844a" d="M69 30q2-7-4-8.5-5-1-7 4z" />
        <ellipse fill="#8e4a2a" stroke="none" cx="19.5" cy="26.5" rx="2.6" ry="2" transform="rotate(-20 19.5 26.5)" />
        <ellipse fill="#8e4a2a" stroke="none" cx="64.5" cy="26.5" rx="2.6" ry="2" transform="rotate(20 64.5 26.5)" />
        {/* head and the big muzzle */}
        <path fill="#c4844a" d="M42 21C24 21 10 32 10 48c0 15 12 24 32 24s32-9 32-24c0-16-14-27-32-27z" />
        <path fill="#94471c" stroke="none" d="M41 30c-9 0-15 9-15 20 0 12 6 20 15 20s15-8 15-20c0-11-6-20-15-20z" />
        {/* sleepy closed eyes */}
        <path fill="none" d="M11.5 45q3 2.5 6 0M66 45q3 2.5 6 0" />
        {/* nose, mouth and a little drool */}
        <path fill="#2b1d14" d="M38.5 68.5q2-1.2 4 0-2 1.6-4 0z" />
        <path fill="none" d="M29 70.5q12 1.2 24-.3" />
        <path fill="#d6ecf5" strokeWidth="1.2" d="M45 71q3-.6 6.5-.3.8 5-1.2 7.5-1.3-2.5-2-.6-2 1.5-3.3-1.6z" />
        {/* the banana, sliding off */}
        <path fill="#f9d34a" transform="translate(0 2.5) rotate(-9 44 13)" d="M23 19c0-4.5 5.5-6.5 13-6.5 7 0 12.5.8 16.5-1 2-1 2.3-3 2.2-5-.2-3 3-4.2 6.3-3.6 4.2.8 6.8 3.6 5.8 6.8-1 3-4.2 4.6-9.3 6.2-7 2.3-14.5 4.1-22.5 4.1-6.5 0-12-.5-12-1z" />
        {/* zzz */}
        <path fill="none" strokeWidth="1.4" d="M74 26h5l-5 5h5M78 17h3.5l-3.5 3.5h3.5" />
      </g>
    </svg>
  );
}
