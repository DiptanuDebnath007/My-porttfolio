import { maplePathD, mulberry32 } from "@/lib/maple";

/**
 * Charcoal-ink Japanese maple branch entering from the top-left corner.
 * Pure SVG, geometry computed deterministically at module load.
 */

type Pt = [number, number];

function catmull(points: Pt[], steps = 14): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Tapered brush stroke along a smooth centerline, with a little dry-brush wobble. */
function taper(points: Pt[], w0: number, w1: number, seed: number) {
  const rnd = mulberry32(seed);
  const c = catmull(points);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(c.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const t = i / (c.length - 1);
    const w = (w0 + (w1 - w0) * Math.pow(t, 0.8)) * (0.88 + rnd() * 0.24) * 0.5;
    left.push([c[i][0] + nx * w, c[i][1] + ny * w]);
    right.push([c[i][0] - nx * w, c[i][1] - ny * w]);
  }
  const f = (n: number) => n.toFixed(1);
  const all = [...left, ...right.reverse()];
  return all.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("") + "Z";
}

const BRANCHES: Array<{ pts: Pt[]; w0: number; w1: number }> = [
  { pts: [[-40, 14], [60, 38], [160, 80], [262, 104], [362, 130], [452, 164], [540, 210], [604, 250]], w0: 18, w1: 1.6 },
  { pts: [[160, 80], [196, 136], [214, 196], [204, 252]], w0: 7, w1: 1.2 },
  { pts: [[362, 130], [402, 100], [456, 88], [508, 94]], w0: 6, w1: 1 },
  { pts: [[262, 104], [300, 168], [330, 214], [374, 248]], w0: 6, w1: 1 },
  { pts: [[452, 164], [472, 212], [466, 266]], w0: 4, w1: 0.8 },
  { pts: [[60, 38], [112, 8], [176, -6]], w0: 7, w1: 1.2 },
  { pts: [[540, 210], [566, 186], [598, 180]], w0: 3, w1: 0.6 },
];

const BRANCH_PATHS = BRANCHES.map((b, i) => taper(b.pts, b.w0, b.w1, 100 + i));

type BranchLeaf = { x: number; y: number; size: number; rot: number; fill: string; opacity: number; seed: number };

const LEAF_COLORS = ["#C83E2B", "#D96B27", "#C83E2B", "#B9462A", "#6B7F6A", "#3A3936"];

const BRANCH_LEAVES: BranchLeaf[] = (() => {
  const rnd = mulberry32(42);
  const anchors: Array<[number, number, number]> = [
    [204, 252, 180], [214, 200, 140], [190, 150, 200], [374, 248, 170], [330, 214, 215],
    [508, 94, 70], [456, 88, 20], [466, 266, 185], [604, 250, 150], [598, 180, 100],
    [176, -6, 60], [120, 14, 10], [300, 168, 235], [420, 150, 195], [540, 212, 165],
    [90, 46, 210], [250, 108, 160],
  ];
  return anchors.map(([x, y, deg], i) => ({
    x,
    y,
    size: 15 + rnd() * 14,
    rot: deg + (rnd() - 0.5) * 30,
    fill: LEAF_COLORS[Math.floor(rnd() * LEAF_COLORS.length)],
    opacity: 0.55 + rnd() * 0.35,
    seed: 7 + i * 13,
  }));
})();

const LEAF_PATHS = BRANCH_LEAVES.map((l) => maplePathD(l.seed, l.size, 0, -l.size * 0.95));

export function MapleBranch() {
  return (
    <svg
      viewBox="-20 -20 640 330"
      className="absolute left-0 top-0 w-[min(78vw,340px)] sm:w-[clamp(300px,40vw,640px)]"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="branch-wash" x="-20%" y="-30%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      {/* Diluted ink wash underneath the branch. */}
      <g filter="url(#branch-wash)" opacity="0.09" fill="#141413">
        {BRANCH_PATHS.slice(0, 2).map((d, i) => (
          <path key={i} d={d} transform="translate(6 10) scale(1.02)" strokeWidth="18" stroke="#141413" />
        ))}
      </g>

      {/* Leaves behind the branch. */}
      <g filter="url(#sumi-ink-edge)">
        {BRANCH_LEAVES.map((l, i) =>
          i % 2 === 0 ? (
            <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}>
              <path d={LEAF_PATHS[i]} fill={l.fill} opacity={l.opacity * 0.55} transform="translate(2 2)" />
              <path d={LEAF_PATHS[i]} fill={l.fill} opacity={l.opacity * 0.6} />
              <line x1="0" y1="0" x2="0" y2={-l.size * 0.9} stroke="#141413" strokeOpacity="0.25" strokeWidth="0.8" />
            </g>
          ) : null,
        )}
      </g>

      {/* Charcoal branch strokes. */}
      <g filter="url(#sumi-ink-edge)" fill="#141413">
        {BRANCH_PATHS.map((d, i) => (
          <path key={i} d={d} opacity={i === 0 ? 0.92 : 0.82} />
        ))}
        {/* Knots and dry-brush dots. */}
        {[[160, 80, 5], [262, 104, 4], [362, 130, 3.5], [452, 164, 2.6], [60, 38, 5.5]].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx={r * 1.3} ry={r} opacity="0.9" />
        ))}
      </g>

      {/* Leaves in front of the branch. */}
      <g filter="url(#sumi-ink-edge)">
        {BRANCH_LEAVES.map((l, i) =>
          i % 2 === 1 ? (
            <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}>
              <path d={LEAF_PATHS[i]} fill={l.fill} opacity={l.opacity * 0.5} transform="translate(-1.5 1.5) scale(1.04)" />
              <path d={LEAF_PATHS[i]} fill={l.fill} opacity={l.opacity * 0.7} />
              <line x1="0" y1="0" x2="0" y2={-l.size * 0.9} stroke="#141413" strokeOpacity="0.3" strokeWidth="0.8" />
            </g>
          ) : null,
        )}
      </g>
    </svg>
  );
}
