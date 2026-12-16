"use client";

import { useEffect, useRef } from "react";
import { mapleShape, mulberry32 } from "@/lib/maple";
import { useMotion } from "@/components/providers/MotionProvider";
import { MapleBranch } from "@/components/MapleBranch";

/* ------------------------------------------------------------------ */
/* Sprite generation: watercolor maple leaves painted once, offscreen. */
/* ------------------------------------------------------------------ */

type Palette = { light: string; base: string; dark: string };

const PALETTES: Palette[] = [
  { light: "#E27A5E", base: "#C83E2B", dark: "#86281B" }, // muted vermilion
  { light: "#EDA466", base: "#D96B27", dark: "#94481A" }, // burnt sienna
  { light: "#E58A4C", base: "#CF5329", dark: "#8A2E1B" }, // vermilion → sienna
  { light: "#A3B296", base: "#6B7F6A", dark: "#43523F" }, // sage moss
  { light: "#E9935C", base: "#C9572A", dark: "#7E3219" }, // autumn rust
  { light: "#8A857D", base: "#4A4844", dark: "#141413" }, // sumi ink
];

const SPRITE = 160;

function paintLeafSprite(palette: Palette, seed: number, dpr: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const px = Math.round(SPRITE * dpr);
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(dpr, dpr);

  const rnd = mulberry32(seed);
  const { points, lobes } = mapleShape(seed);
  const cx = SPRITE / 2;
  const cy = SPRITE * 0.56;
  const R = SPRITE * 0.42;

  const path = new Path2D();
  points.forEach(([x, y], i) => {
    if (i === 0) path.moveTo(cx + x * R, cy + y * R);
    else path.lineTo(cx + x * R, cy + y * R);
  });
  path.closePath();

  // Petiole.
  ctx.strokeStyle = palette.dark;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.quadraticCurveTo(cx + 3, cy + R * 0.4, cx + 6, cy + R * 0.72);
  ctx.stroke();

  ctx.save();
  ctx.clip(path);

  // Base wash: pigment collects towards the edges.
  const g = ctx.createRadialGradient(cx, cy - R * 0.15, R * 0.05, cx, cy, R * 1.05);
  g.addColorStop(0, palette.light);
  g.addColorStop(0.5, palette.base);
  g.addColorStop(1, palette.dark);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPRITE, SPRITE);

  // Watercolor blooms.
  for (let i = 0; i < 5; i++) {
    const bx = cx + (rnd() - 0.5) * R * 1.3;
    const by = cy + (rnd() - 0.7) * R * 1.2;
    const br = R * (0.25 + rnd() * 0.35);
    const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    bg.addColorStop(0, palette.light);
    bg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pigment granulation.
  ctx.fillStyle = palette.dark;
  for (let i = 0; i < 260; i++) {
    ctx.globalAlpha = 0.06 + rnd() * 0.14;
    ctx.beginPath();
    ctx.arc(rnd() * SPRITE, rnd() * SPRITE, 0.35 + rnd() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Veins from the base to each lobe tip, with a few side veins.
  ctx.strokeStyle = palette.dark;
  ctx.lineCap = "round";
  for (const lobe of lobes) {
    const tx = cx + Math.cos(lobe.angle) * lobe.length * R * 0.9;
    const ty = cy + Math.sin(lobe.angle) * lobe.length * R * 0.9;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 0.6;
    for (let k = 1; k <= 3; k++) {
      const t = k / 4.2;
      const sx = cx + (tx - cx) * t;
      const sy = cy + (ty - cy) * t;
      const len = R * lobe.length * 0.16 * (1 - t * 0.5);
      for (const side of [-1, 1]) {
        const a = lobe.angle + side * 0.75;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Darkened, slightly uneven edge where the wash dried.
  ctx.globalAlpha = 0.38;
  ctx.strokeStyle = palette.dark;
  ctx.lineWidth = 1.1;
  ctx.stroke(path);
  ctx.globalAlpha = 1;
  return canvas;
}

function softenSprite(src: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return src;
  if ("filter" in ctx) ctx.filter = `blur(${Math.max(1, src.width / SPRITE) * 1.6}px)`;
  ctx.drawImage(src, 0, 0);
  return canvas;
}

function paintMistSprite(dpr: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const s = Math.round(32 * dpr);
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(20,20,19,0.9)");
  g.addColorStop(0.4, "rgba(20,20,19,0.35)");
  g.addColorStop(1, "rgba(20,20,19,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return canvas;
}

/* ------------------------------------------------------------------ */
/* Physics                                                             */
/* ------------------------------------------------------------------ */

type Leaf = {
  x: number;
  y: number;
  baseX: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  pitch: number;
  pitchSpeed: number;
  roll: number;
  rollSpeed: number;
  size: number;
  depth: number;
  sprite: number;
  drifter: boolean;
  driftVx: number;
  age: number;
};

type Mist = { x: number; y: number; r: number; vx: number; vy: number; a: number; phase: number };

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function branchSize(W: number) {
  const bw = W < 640 ? Math.min(W * 0.78, 340) : Math.min(Math.max(300, W * 0.4), 640);
  return { bw, bh: bw * (330 / 640) };
}

function makeLeaf(W: number, H: number, rnd: () => number, depth: number, initial: boolean, mobile: boolean): Leaf {
  const { bw, bh } = branchSize(W);
  const corridor = Math.max(W * 0.3, 120);
  const spawnMaxX = Math.min(bw * 0.92, corridor);
  const drifter = rnd() < 0.13;
  const baseX = 8 + rnd() * spawnMaxX;
  const y = initial ? rnd() * H : bh * (0.15 + rnd() * 0.55);
  const scale = mobile ? 0.82 : 1;
  return {
    x: baseX,
    y,
    baseX,
    vy: (18 + depth * 36 + rnd() * 14) * (mobile ? 0.85 : 1),
    swayAmp: 14 + rnd() * 30,
    swayFreq: 0.5 + rnd() * 0.9,
    phase: rnd() * Math.PI * 2,
    rot: rnd() * Math.PI * 2,
    rotSpeed: (rnd() - 0.5) * 1.4,
    pitch: rnd() * Math.PI * 2,
    pitchSpeed: 0.8 + rnd() * 2.2,
    roll: rnd() * Math.PI * 2,
    rollSpeed: 0.4 + rnd() * 1.2,
    size: (13 + depth * 26 + rnd() * 6) * scale,
    depth,
    sprite: Math.floor(rnd() * PALETTES.length),
    drifter,
    driftVx: drifter ? 16 + rnd() * 26 : 0,
    age: initial ? 10 : 0,
  };
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function SumiMapleEnvironment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { motionEnabled } = useMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1.5× is indistinguishable for soft watercolour sprites and saves ~45% fill-rate on Retina.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const host = canvas.parentElement ?? canvas;
    const rnd = mulberry32((Math.random() * 1e9) | 0);

    const sharp = PALETTES.map((p, i) => paintLeafSprite(p, 11 + i * 31, dpr));
    const soft = sharp.map(softenSprite);
    const mistSprite = paintMistSprite(dpr);

    let W = window.innerWidth;
    let H = window.innerHeight;
    let mobile = W < 768;
    let leaves: Leaf[] = [];
    let mist: Mist[] = [];

    const pointer = { tx: 0, x: 0 };
    let raf = 0;
    let last = 0;
    let time = 0;
    let gust = 0;
    let nextGust = 4 + rnd() * 6;

    const populate = () => {
      const count = mobile ? 14 : 34;
      leaves = Array.from({ length: count }, () => makeLeaf(W, H, rnd, Math.pow(rnd(), 0.85), true, mobile));
      leaves.sort((a, b) => a.depth - b.depth);
      mist = Array.from({ length: mobile ? 8 : 18 }, () => ({
        x: rnd() * W * 0.42,
        y: rnd() * H,
        r: 2 + rnd() * 5,
        vx: 2 + rnd() * 5,
        vy: -(2 + rnd() * 6),
        a: 0.05 + rnd() * 0.08,
        phase: rnd() * Math.PI * 2,
      }));
    };

    const resize = () => {
      const nextW = Math.max(1, host.clientWidth);
      const nextH = Math.max(1, host.clientHeight);
      const wasMobile = mobile;
      W = nextW;
      H = nextH;
      mobile = W < 768;
      // Leaves and mist never travel past ~58% of the width (drifters fade out there), so the
      // canvas only covers that strip instead of the whole screen.
      const cw = Math.min(W, Math.ceil(W * 0.62 + 64));
      canvas.style.width = `${cw}px`;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(H * dpr);
      if (!leaves.length || wasMobile !== mobile) populate();
      if (!motionEnabled) drawStatic();
    };

    const drawLeaf = (l: Leaf, alpha: number, parallax: number) => {
      const sx = Math.cos(l.pitch);
      const scaleX = Math.sign(sx || 1) * Math.max(0.12, Math.abs(sx));
      const scaleY = 0.78 + 0.22 * Math.abs(Math.cos(l.roll));
      const cos = Math.cos(l.rot);
      const sin = Math.sin(l.rot);
      const s = l.size * dpr;
      ctx.setTransform(
        cos * scaleX * dpr,
        sin * scaleX * dpr,
        -sin * scaleY * dpr,
        cos * scaleY * dpr,
        (l.x + parallax) * dpr,
        l.y * dpr,
      );
      // The underside of the leaf reads slightly paler.
      ctx.globalAlpha = alpha * (sx < 0 ? 0.8 : 1);
      const sprite = l.depth < 0.38 ? soft[l.sprite] : sharp[l.sprite];
      ctx.drawImage(sprite, -s / 2 / dpr, -s / 2 / dpr, s / dpr, s / dpr);
    };

    const drawMist = () => {
      for (const m of mist) {
        const fade = 1 - smoothstep(W * 0.3, W * 0.5, m.x);
        ctx.globalAlpha = m.a * fade * (0.6 + 0.4 * Math.sin(time * 0.6 + m.phase));
        const s = m.r * 2;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.drawImage(mistSprite, m.x - s / 2, m.y - s / 2, s, s);
      }
    };

    const leafAlpha = (l: Leaf) => {
      const fadeIn = Math.min(1, l.age / 1.2);
      const driftFade = l.drifter ? 1 - smoothstep(W * 0.36, W * 0.56, l.x) : 1;
      const edgeFade = 1 - smoothstep(H - 40, H + 30, l.y);
      const depthAlpha = 0.32 + l.depth * 0.6;
      return fadeIn * driftFade * edgeFade * depthAlpha;
    };

    function drawStatic() {
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      const still = mulberry32(2024);
      const { bh } = branchSize(W);
      const n = mobile ? 5 : 9;
      for (let i = 0; i < n; i++) {
        const depth = 0.3 + still() * 0.7;
        const l = makeLeaf(W, H, still, depth, false, mobile);
        l.y = bh * 0.6 + still() * (H - bh * 0.6) * 0.9;
        l.age = 10;
        l.drifter = false;
        l.pitch = still() * 0.8;
        drawLeaf(l, (0.32 + depth * 0.55) * 0.85, 0);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
    }

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      time += dt;

      // Wind: layered slow sines plus occasional gusts and pointer parallax.
      nextGust -= dt;
      if (nextGust <= 0) {
        gust = 26 + rnd() * 34;
        nextGust = 5 + rnd() * 8;
      }
      gust *= Math.pow(0.35, dt);
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.5);
      const wind = 9 * Math.sin(time * 0.13) + 6 * Math.sin(time * 0.41 + 1.3) + gust + pointer.x * 14;
      const corridor = Math.max(W * 0.3, 120);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const m of mist) {
        m.x += (m.vx + wind * 0.15) * dt;
        m.y += m.vy * dt;
        if (m.y < -20 || m.x > W * 0.55) {
          m.y = H + 10;
          m.x = rnd() * W * 0.35;
        }
      }
      drawMist();

      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        l.age += dt;
        const depthMul = 0.55 + l.depth * 0.75;
        l.baseX += (wind * 0.55 * depthMul + l.driftVx) * dt;
        if (!l.drifter && l.baseX > corridor) l.baseX -= (l.baseX - corridor) * 0.9 * dt;
        l.y += l.vy * dt * (1 + gust * 0.004);
        l.phase += l.swayFreq * dt;
        l.x = l.baseX + Math.sin(l.phase) * l.swayAmp;
        l.rot += (l.rotSpeed + Math.cos(l.phase) * 0.45) * dt;
        l.pitch += l.pitchSpeed * dt;
        l.roll += l.rollSpeed * dt;

        const gone = l.y > H + 40 || l.x < -80 || (l.drifter && l.x > W * 0.58);
        if (gone) {
          leaves[i] = makeLeaf(W, H, rnd, l.depth, false, mobile);
          continue;
        }
        const alpha = leafAlpha(l);
        if (alpha > 0.01) drawLeaf(l, alpha, pointer.x * (4 + l.depth * 14));
      }
      ctx.globalAlpha = 1;
    };

    const start = () => {
      if (raf || !motionEnabled || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const onVisibility = () => (document.hidden ? stop() : start());
    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / W) * 2 - 1;
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointer, { passive: true });

    if (motionEnabled) start();
    else drawStatic();

    return () => {
      stop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [motionEnabled]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <div className="washi-wash" />
      <canvas ref={canvasRef} className="absolute left-0 top-0 h-full w-full" />
      <MapleBranch />
    </div>
  );
}
