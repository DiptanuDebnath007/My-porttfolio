"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { mulberry32 } from "@/lib/maple";
import { useMotion } from "@/components/providers/MotionProvider";

/**
 * Interactive ink-spill heading.
 *
 * The real <h1>/<h2> stays in the DOM (SEO, screen readers, wrapping). Two
 * aria-hidden canvases sit on top of it:
 *   1. an ink layer of liquid droplets, run through the #ink-spill SVG
 *      displacement filter for organic edges;
 *   2. a glyph layer that redraws the exact letterforms (measured from the
 *      DOM with Range rects) in washi, masked to the droplets — so touched
 *      letters invert to #F4EFE6 on #141413.
 */

type Tag = "h1" | "h2" | "h3";

type Props = {
  as?: Tag;
  children: ReactNode;
  className?: string;
  id?: string;
};

type Glyph = { ch: string; x: number; baseline: number; font: string };

type Drop = {
  x: number;
  y: number;
  r: number;
  born: number;
  radii: number[];
  wobble: number[];
  satellites: Array<{ a: number; d: number; r: number }>;
};

const BLEED = 28;
const GROW_MS = 380;
const HOLD_MS = 1500;
const DISSOLVE_MS = 650;
const LIFE_MS = HOLD_MS + DISSOLVE_MS;
const MAX_DROPS = 140;
const WASHI = "#F4EFE6";
const INK = "#141413";

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function blobPath(ctx: CanvasRenderingContext2D, d: Drop, radius: number, time: number) {
  const n = d.radii.length;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const f = d.radii[i] + 0.045 * Math.sin(time * 0.0021 + d.wobble[i]);
    pts.push([d.x + Math.cos(a) * radius * f, d.y + Math.sin(a) * radius * f]);
  }
  ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  ctx.closePath();
  for (const s of d.satellites) {
    const sx = d.x + Math.cos(s.a) * radius * s.d;
    const sy = d.y + Math.sin(s.a) * radius * s.d;
    const sr = radius * s.r;
    ctx.moveTo(sx + sr, sy);
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  }
}

export function InkHeading({ as = "h2", children, className = "", id }: Props) {
  const Tag = as;
  const { motionEnabled } = useMotion();
  const hostRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const glyphRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const base = textRef.current;
    const ink = inkRef.current;
    const glyphCanvas = glyphRef.current;
    if (!host || !base || !ink || !glyphCanvas || !motionEnabled) return;
    const inkCtx = ink.getContext("2d");
    const glyphCtx = glyphCanvas.getContext("2d");
    if (!inkCtx || !glyphCtx) return;

    const mask = document.createElement("canvas");
    const maskCtx = mask.getContext("2d");
    if (!maskCtx) return;

    const rnd = mulberry32((Math.random() * 1e9) | 0);
    let dpr = 1;
    let w = 0;
    let h = 0;
    let fontSize = 64;
    let glyphs: Glyph[] = [];
    let drops: Drop[] = [];
    let raf = 0;
    let hovered = false;
    let lastSpawn = { x: -1e4, y: -1e4, t: 0 };
    const pointer = { x: 0, y: 0 };
    /** Heading position in page coordinates: pointer moves never read layout. */
    let origin = { x: 0, y: 0 };
    let fontsReady = false;
    // The displacement filter is only attached while there is ink to displace; an idle
    // heading is a plain, empty canvas the compositor can skip.
    let filterOn = false;
    const setFilter = (on: boolean) => {
      if (on === filterOn) return;
      filterOn = on;
      ink.style.filter = on ? "url(#ink-spill)" : "";
    };

    const measure = () => {
      const rect = host.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      origin = { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
      for (const c of [ink, glyphCanvas, mask]) {
        c.width = Math.round((w + BLEED * 2) * dpr);
        c.height = Math.round((h + BLEED * 2) * dpr);
      }
      if (!fontsReady) return;

      const next: Glyph[] = [];
      const range = document.createRange();
      const walker = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent) continue;
        const cs = getComputedStyle(parent);
        fontSize = parseFloat(cs.fontSize) || fontSize;
        const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const upper = cs.textTransform === "uppercase";
        glyphCtx.font = font;
        const text = node.textContent ?? "";
        for (let i = 0; i < text.length; i++) {
          const raw = text[i];
          if (/\s/.test(raw)) continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getClientRects()[0];
          if (!r) continue;
          const ch = upper ? raw.toUpperCase() : raw;
          const m = glyphCtx.measureText(ch);
          const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
          const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
          const baseline = r.top - rect.top + (r.height - (asc + desc)) / 2 + asc;
          next.push({ ch, x: r.left - rect.left, baseline, font });
        }
      }
      glyphs = next;
      render(performance.now());
    };

    const spawn = (x: number, y: number, now: number, scale = 1) => {
      const n = 12;
      const r = fontSize * (0.26 + rnd() * 0.3) * scale;
      drops.push({
        x: x + (rnd() - 0.5) * fontSize * 0.12,
        y: y + (rnd() - 0.5) * fontSize * 0.12,
        r,
        born: now,
        radii: Array.from({ length: n }, () => 0.8 + rnd() * 0.36),
        wobble: Array.from({ length: n }, () => rnd() * Math.PI * 2),
        satellites:
          rnd() < 0.45
            ? Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => ({
                a: rnd() * Math.PI * 2,
                d: 1.08 + rnd() * 0.45,
                r: 0.07 + rnd() * 0.11,
              }))
            : [],
      });
      if (drops.length > MAX_DROPS) drops.splice(0, drops.length - MAX_DROPS);
    };

    const dropState = (d: Drop, now: number) => {
      const age = now - d.born;
      const grow = easeOut(Math.min(1, age / GROW_MS));
      const dissolve = age > HOLD_MS ? Math.min(1, (age - HOLD_MS) / DISSOLVE_MS) : 0;
      return { radius: d.r * grow * (1 - 0.25 * dissolve), alpha: 1 - easeOut(dissolve) };
    };

    function render(now: number) {
      const W = ink!.width;
      const H = ink!.height;
      inkCtx!.setTransform(1, 0, 0, 1, 0, 0);
      inkCtx!.clearRect(0, 0, W, H);
      glyphCtx!.setTransform(1, 0, 0, 1, 0, 0);
      glyphCtx!.clearRect(0, 0, W, H);
      if (!drops.length) return;

      maskCtx!.setTransform(1, 0, 0, 1, 0, 0);
      maskCtx!.clearRect(0, 0, W, H);

      const t = (ctx: CanvasRenderingContext2D) => ctx.setTransform(dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr);
      t(inkCtx!);
      t(maskCtx!);
      t(glyphCtx!);

      inkCtx!.fillStyle = INK;
      maskCtx!.fillStyle = "#000";
      for (const d of drops) {
        const { radius, alpha } = dropState(d, now);
        if (radius < 0.5 || alpha <= 0.01) continue;
        inkCtx!.globalAlpha = alpha;
        inkCtx!.beginPath();
        blobPath(inkCtx!, d, radius, now);
        inkCtx!.fill();
        // The displacement filter moves ink edges by up to ~8px; keep the glyph mask inside it.
        const inner = radius - 8;
        if (inner > 2) {
          maskCtx!.globalAlpha = alpha;
          maskCtx!.beginPath();
          blobPath(maskCtx!, d, inner, now);
          maskCtx!.fill();
        }
      }
      inkCtx!.globalAlpha = 1;
      maskCtx!.globalAlpha = 1;

      glyphCtx!.fillStyle = WASHI;
      glyphCtx!.textBaseline = "alphabetic";
      let lastFont = "";
      for (const g of glyphs) {
        if (g.font !== lastFont) {
          glyphCtx!.font = g.font;
          lastFont = g.font;
        }
        glyphCtx!.fillText(g.ch, g.x, g.baseline);
      }
      glyphCtx!.setTransform(1, 0, 0, 1, 0, 0);
      glyphCtx!.globalCompositeOperation = "destination-in";
      glyphCtx!.drawImage(mask, 0, 0);
      glyphCtx!.globalCompositeOperation = "source-over";
    }

    const loop = (now: number) => {
      drops = drops.filter((d) => now - d.born < LIFE_MS);
      // Keep letters under a resting cursor soaked.
      if (hovered && now - lastSpawn.t > 260) {
        spawn(pointer.x, pointer.y, now, 0.75);
        lastSpawn = { x: pointer.x, y: pointer.y, t: now };
      }
      render(now);
      if (hovered || drops.length) raf = requestAnimationFrame(loop);
      else {
        // Nothing left: stop the loop entirely and drop the filter.
        raf = 0;
        render(now);
        setFilter(false);
      }
    };

    const ensureLoop = () => {
      if (!raf) {
        setFilter(true);
        raf = requestAnimationFrame(loop);
      }
    };

    const local = (e: PointerEvent) => ({
      x: e.clientX + window.scrollX - origin.x,
      y: e.clientY + window.scrollY - origin.y,
    });

    const onEnter = (e: PointerEvent) => {
      hovered = true;
      // Re-anchor once per hover (cheap, and robust to layout shifts above the heading).
      const rect = host.getBoundingClientRect();
      origin = { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
      const p = local(e);
      pointer.x = p.x;
      pointer.y = p.y;
      lastSpawn = { x: -1e4, y: -1e4, t: 0 };
      ensureLoop();
    };

    const onMove = (e: PointerEvent) => {
      hovered = true;
      const p = local(e);
      pointer.x = p.x;
      pointer.y = p.y;
      const now = performance.now();
      const spacing = Math.max(10, fontSize * 0.16);
      const dx = p.x - lastSpawn.x;
      const dy = p.y - lastSpawn.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 400) {
        spawn(p.x, p.y, now);
        lastSpawn = { x: p.x, y: p.y, t: now };
      } else if (dist >= spacing) {
        const steps = Math.min(8, Math.floor(dist / spacing));
        for (let i = 1; i <= steps; i++) {
          spawn(lastSpawn.x + (dx * i) / steps, lastSpawn.y + (dy * i) / steps, now);
        }
        lastSpawn = { x: p.x, y: p.y, t: now };
      }
      ensureLoop();
    };

    const onLeave = () => {
      hovered = false;
      ensureLoop();
    };

    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measure, 100);
    });
    ro.observe(host);
    let cancelled = false;
    measure();
    document.fonts.ready.then(() => {
      if (cancelled) return;
      fontsReady = true;
      measure();
    });

    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointercancel", onLeave);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      setFilter(false);
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointercancel", onLeave);
      inkCtx.clearRect(0, 0, ink.width, ink.height);
      glyphCtx.clearRect(0, 0, glyphCanvas.width, glyphCanvas.height);
    };
  }, [motionEnabled]);

  const canvasStyle = {
    left: -BLEED,
    top: -BLEED,
    width: `calc(100% + ${BLEED * 2}px)`,
    height: `calc(100% + ${BLEED * 2}px)`,
  } as const;

  return (
    <Tag ref={hostRef} id={id} className={`relative ${className}`}>
      <span ref={textRef} className="relative">
        {children}
      </span>
      <canvas
        ref={inkRef}
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={canvasStyle}
      />
      <canvas ref={glyphRef} aria-hidden="true" className="pointer-events-none absolute" style={canvasStyle} />
    </Tag>
  );
}
