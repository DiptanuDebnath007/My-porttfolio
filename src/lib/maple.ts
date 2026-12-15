/**
 * Procedural Japanese maple (Acer palmatum) leaf geometry.
 * Deterministic for a given seed, so it renders identically on server and client.
 */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Lobe = { angle: number; length: number; width: number };

export type MapleShape = {
  /** Outline points in unit space, leaf centred at (0,0), tip pointing up (-y). */
  points: Array<[number, number]>;
  lobes: Lobe[];
};

/**
 * Builds a 7-lobed palmate outline. Each lobe is a pointed spike with fine serration.
 */
export function mapleShape(seed: number, samples = 220): MapleShape {
  const rnd = mulberry32(seed);
  const up = -Math.PI / 2;
  const spread = 0.78 + rnd() * 0.14;
  const lobes: Lobe[] = [
    { angle: up, length: 1, width: 0.34 + rnd() * 0.05 },
    { angle: up - spread, length: 0.9 + rnd() * 0.08, width: 0.33 },
    { angle: up + spread, length: 0.9 + rnd() * 0.08, width: 0.33 },
    { angle: up - spread * 2, length: 0.72 + rnd() * 0.08, width: 0.32 },
    { angle: up + spread * 2, length: 0.72 + rnd() * 0.08, width: 0.32 },
    { angle: up - spread * 2.85, length: 0.42 + rnd() * 0.08, width: 0.3 },
    { angle: up + spread * 2.85, length: 0.42 + rnd() * 0.08, width: 0.3 },
  ];
  const serrPhase = rnd() * Math.PI * 2;
  const rMin = 0.2;
  const points: Array<[number, number]> = [];

  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2 - Math.PI;
    let r = rMin;
    for (const lobe of lobes) {
      let d = theta - lobe.angle;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const x = Math.abs(d) / lobe.width;
      if (x < 1) {
        // Pointed tip, slightly convex flanks.
        const f = Math.pow(1 - x, 1.35) * (1 + 0.25 * Math.sin(Math.PI * (1 - x)));
        r = Math.max(r, rMin + (lobe.length - rMin) * Math.min(1, f));
      }
    }
    const serration = 1 + 0.035 * Math.sin(theta * 46 + serrPhase) * (r / 1);
    r *= serration;
    points.push([Math.cos(theta) * r, Math.sin(theta) * r]);
  }
  return { points, lobes };
}

/** SVG path string for a maple outline scaled to `size` (radius). */
export function maplePathD(seed: number, size: number, cx = 0, cy = 0) {
  const { points } = mapleShape(seed, 160);
  const f = (n: number) => n.toFixed(2);
  let d = "";
  points.forEach(([x, y], i) => {
    d += `${i === 0 ? "M" : "L"}${f(cx + x * size)} ${f(cy + y * size)}`;
  });
  return d + "Z";
}
