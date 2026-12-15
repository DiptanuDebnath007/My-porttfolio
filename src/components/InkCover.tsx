import { maplePathD, mulberry32 } from "@/lib/maple";
import type { Project } from "@/data/portfolio";

const ACCENTS: Record<Project["accent"], string> = {
  vermilion: "#C83E2B",
  sienna: "#D96B27",
  moss: "#6B7F6A",
  ink: "#57534E",
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Generated sumi-e cover art: an ensō brush circle, a color wash and a single leaf. */
export function InkCover({ project, className = "" }: { project: Project; className?: string }) {
  const seed = hash(project.slug);
  const rnd = mulberry32(seed);
  const accent = ACCENTS[project.accent];
  const cx = 200 + (rnd() - 0.5) * 80;
  const cy = 125 + (rnd() - 0.5) * 30;
  const r = 70 + rnd() * 20;
  const start = rnd() * Math.PI * 2;
  const sweep = Math.PI * (1.6 + rnd() * 0.3);
  const steps = 48;
  const outer: string[] = [];
  const inner: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + sweep * t;
    const w = 3 + 10 * Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - t * 0.4);
    outer.push(`${(cx + Math.cos(a) * (r + w)).toFixed(1)} ${(cy + Math.sin(a) * (r + w)).toFixed(1)}`);
    inner.push(`${(cx + Math.cos(a) * (r - w * 0.6)).toFixed(1)} ${(cy + Math.sin(a) * (r - w * 0.6)).toFixed(1)}`);
  }
  const enso = `M${outer.join("L")}L${inner.reverse().join("L")}Z`;
  const leafX = cx + Math.cos(start + sweep + 0.5) * (r + 30);
  const leafY = cy + Math.sin(start + sweep + 0.5) * (r + 30);
  const leaf = maplePathD(seed % 997, 22 + rnd() * 10, 0, 0);
  const washX = 120 + rnd() * 160;

  return (
    <svg viewBox="0 0 400 250" className={className} role="img" aria-label={`${project.title} cover art`}>
      <rect width="400" height="250" fill="#EBE4D7" />
      <g filter="url(#ink-wash)">
        <ellipse cx={washX} cy="170" rx="150" ry="60" fill={accent} opacity="0.16" />
        <ellipse cx={washX + 40} cy="190" rx="110" ry="36" fill={accent} opacity="0.12" />
        <path d={enso} fill="#141413" opacity="0.88" />
      </g>
      <g transform={`translate(${leafX.toFixed(1)} ${leafY.toFixed(1)}) rotate(${Math.round(rnd() * 360)})`} filter="url(#sumi-ink-edge)">
        <path d={leaf} fill={accent} opacity="0.85" />
      </g>
      <text x="20" y="234" fontSize="8" fontWeight="700" letterSpacing="2.4" fill="#57534E" style={{ fontFamily: "var(--font-manrope)" }}>
        {project.category.toUpperCase()} · {project.year}
      </text>
    </svg>
  );
}
