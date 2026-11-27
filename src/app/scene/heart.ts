/** SVG path for a heart centred on (cx, cy), `s` wide. Used by every heart in the scene. */
export function heartPath(cx: number, cy: number, s: number): string {
  const p = (x: number, y: number) => `${(cx + x * s).toFixed(2)} ${(cy + y * s).toFixed(2)}`;
  return [
    `M${p(0, -0.18)}`,
    `C${p(-0.08, -0.42)} ${p(-0.5, -0.46)} ${p(-0.5, -0.12)}`,
    `C${p(-0.5, 0.12)} ${p(-0.22, 0.28)} ${p(0, 0.46)}`,
    `C${p(0.22, 0.28)} ${p(0.5, 0.12)} ${p(0.5, -0.12)}`,
    `C${p(0.5, -0.46)} ${p(0.08, -0.42)} ${p(0, -0.18)}Z`,
  ].join(" ");
}

/** Small deterministic PRNG so generated artwork is identical on server and client. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A leafy wreath: almond leaves laid along a ring, alternating slightly in
 * and out, as one path. `leaf` is each leaf's length.
 */
export function wreathPath(cx: number, cy: number, r: number, count: number, leaf: number): string {
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rr = r + (i % 2 === 0 ? leaf * 0.18 : -leaf * 0.18);
    const mx = cx + Math.cos(a) * rr;
    const my = cy + Math.sin(a) * rr;
    // Leaves lean along the ring, tilted outward/inward alternately.
    const t = a + Math.PI / 2 + (i % 2 === 0 ? 0.45 : -0.45);
    const dx = (Math.cos(t) * leaf) / 2;
    const dy = (Math.sin(t) * leaf) / 2;
    const nx = -Math.sin(t) * leaf * 0.28;
    const ny = Math.cos(t) * leaf * 0.28;
    const f = (n: number) => n.toFixed(2);
    parts.push(
      `M${f(mx - dx)} ${f(my - dy)} Q${f(mx + nx)} ${f(my + ny)} ${f(mx + dx)} ${f(my + dy)} Q${f(mx - nx)} ${f(my - ny)} ${f(mx - dx)} ${f(my - dy)}Z`,
    );
  }
  return parts.join(" ");
}
