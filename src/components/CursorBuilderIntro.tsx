"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/providers/MotionProvider";
import { markIntroSeen, readIntroPhase, setIntroPhase } from "@/lib/intro";
import { mulberry32 } from "@/lib/maple";

/**
 * First-visit intro: a swarm of collaborative cursors traces the 墨 seal logo,
 * builds the above-the-fold sections ([data-build-step] targets), then flies
 * into the tiny house ([data-tiny-house-door]) in the bottom-left corner.
 *
 * Everything runs in one requestAnimationFrame loop writing transforms to refs;
 * target rects are measured once when the build starts.
 */

const CURSORS = [
  { name: "UI", color: "#C83E2B" },
  { name: "INK", color: "#141413" },
  { name: "MOTION", color: "#D96B27" },
  { name: "CODE", color: "#3E5C76" },
  { name: "VFX", color: "#7A4A5A" },
  { name: "3D", color: "#6B7F6A" },
  { name: "TYPE", color: "#A9792A" },
  { name: "A11Y", color: "#3F7470" },
  { name: "GRID", color: "#57534E" },
  { name: "PERF", color: "#B4636A" },
] as const;

type Kind = "drag" | "draw" | "resize" | "click";

const STEPS: Array<{ step: number; label: string; kind: Kind; team: number; teamMobile: number }> = [
  { step: 1, label: "header.nav", kind: "drag", team: 3, teamMobile: 2 },
  { step: 2, label: "hero.title", kind: "draw", team: 3, teamMobile: 2 },
  { step: 3, label: "hero.portrait", kind: "resize", team: 2, teamMobile: 2 },
  { step: 4, label: "hero.cta", kind: "click", team: 2, teamMobile: 2 },
];

// Timeline (ms).
const ENTER_END = 700;
const ORBIT_END = 1400;
const SEAL_DRAW_START = 560;
const STEP_START = 1450;
const STEP_GAP = 420;
const FLY = 340;
const WORK: Record<Kind, number> = { drag: 380, draw: 540, resize: 420, click: 360 };
const RETIRE = 640;
const RETIRE_STAGGER = 42;

type Vec = { x: number; y: number };

type Seg = {
  t0: number;
  t1: number;
  from: Vec;
  to: Vec;
  ctrl?: Vec;
  orbit?: { p0: number; p1: number };
  s0: number;
  s1: number;
  fadeOut?: boolean;
  ease: (t: number) => number;
};

type Timed = { t: number; run: () => void; done?: boolean };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const linear = (t: number) => t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Squircle outline of the hanko seal, parameterised 0..1 starting at the top. */
function sealPoint(p: number, c: Vec, h: number): Vec {
  const th = p * Math.PI * 2 - Math.PI / 2;
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  return {
    x: c.x + h * Math.sign(cs) * Math.pow(Math.abs(cs), 0.45),
    y: c.y + h * Math.sign(sn) * Math.pow(Math.abs(sn), 0.45),
  };
}

function bezier(a: Vec, c: Vec, b: Vec, t: number): Vec {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

export function CursorBuilderIntro() {
  const { motionEnabled, lenisRef } = useMotion();
  const cursorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
  const sealRef = useRef<SVGSVGElement>(null);
  const sealPathRef = useRef<SVGPathElement>(null);
  const sealCharRef = useRef<SVGTextElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const skipHandlerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (readIntroPhase() === "done") return;

    const targets = () => Array.from(document.querySelectorAll<HTMLElement>("[data-build-step]"));
    const lockables = () =>
      [document.getElementById("main"), document.getElementById("site-header")].filter(Boolean) as HTMLElement[];

    let raf = 0;
    let startRaf = 0;
    let started = false;
    let finished = false;
    const timers: number[] = [];

    const preventScroll = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const SCROLL_KEYS = new Set([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        complete(true);
        return;
      }
      if (SCROLL_KEYS.has(e.key) && e.target !== skipRef.current) e.preventDefault();
    };

    const unlock = () => {
      lockables().forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("wheel", preventScroll, { capture: true });
      window.removeEventListener("touchmove", preventScroll, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      lenisRef.current?.start();
    };

    const hideOverlay = () => {
      cursorRefs.current.forEach((el) => {
        if (el) el.style.opacity = "0";
      });
      frameRefs.current.forEach((el) => {
        if (el) el.dataset.state = "done";
      });
      if (sealRef.current) sealRef.current.style.opacity = "0";
    };

    /** Ends the intro. `skipped` jumps straight to the finished page. */
    function complete(skipped: boolean) {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(startRaf);
      targets().forEach((el) => el.setAttribute("data-built", ""));
      unlock();
      markIntroSeen();
      if (skipped) hideOverlay();
      if (!started || !skipped) {
        setIntroPhase("done");
        return;
      }
      // Let the skeletons fade into place before dropping the intro styles.
      setIntroPhase("retiring");
      timers.push(window.setTimeout(() => setIntroPhase("done"), 650));
    }

    skipHandlerRef.current = () => complete(true);

    if (!motionEnabled || readIntroPhase() !== "pending") {
      complete(false);
      return () => {
        skipHandlerRef.current = null;
      };
    }

    const start = () => {
      started = true;
      setIntroPhase("building");
      lockables().forEach((el) => el.setAttribute("inert", ""));
      window.addEventListener("wheel", preventScroll, { capture: true, passive: false });
      window.addEventListener("touchmove", preventScroll, { capture: true, passive: false });
      window.addEventListener("keydown", onKey, { capture: true });
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true });
        lenis.stop();
      } else {
        window.scrollTo(0, 0);
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const rnd = mulberry32((Math.random() * 1e9) | 0);
      const count = mobile ? 8 : CURSORS.length;
      const clampV = (v: Vec): Vec => ({
        x: Math.min(vw - 14, Math.max(14, v.x)),
        y: Math.min(vh - 14, Math.max(14, v.y)),
      });

      // --- Measure once ---------------------------------------------------
      const rects = new Map<number, DOMRect>();
      targets().forEach((el) => {
        const step = Number(el.dataset.buildStep);
        const r = el.getBoundingClientRect();
        // Undo the skeleton offsets so frames sit where the section lands.
        if (step === 1) rects.set(step, new DOMRect(r.x, r.y + 28, r.width, r.height));
        else if (step === 4) rects.set(step, new DOMRect(r.x, r.y - 18, r.width, r.height));
        else if (step === 3) {
          const w = r.width / 0.94;
          const h = r.height / 0.94;
          rects.set(step, new DOMRect(r.x - (w - r.width) / 2, r.y - (h - r.height) / 2, w, h));
        } else rects.set(step, r);
      });
      const door = document.querySelector("[data-tiny-house-door]")?.getBoundingClientRect();
      const doorPt: Vec = door ? { x: door.x + door.width / 2, y: door.y + door.height * 0.7 } : { x: 36, y: vh - 30 };

      // --- Seal geometry --------------------------------------------------
      const sealC: Vec = { x: vw / 2, y: vh * 0.47 };
      const sealH = Math.min(118, Math.min(vw, vh) * 0.24);
      const seal = sealRef.current;
      if (seal && sealPathRef.current && sealCharRef.current) {
        seal.style.left = `${sealC.x - sealH - 20}px`;
        seal.style.top = `${sealC.y - sealH - 20}px`;
        seal.setAttribute("width", String(sealH * 2 + 40));
        seal.setAttribute("height", String(sealH * 2 + 40));
        const local = { x: sealH + 20, y: sealH + 20 };
        let d = "";
        for (let i = 0; i <= 120; i++) {
          const p = sealPoint(i / 120, local, sealH);
          d += `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        }
        sealPathRef.current.setAttribute("d", d + "Z");
        sealCharRef.current.setAttribute("x", String(local.x));
        sealCharRef.current.setAttribute("y", String(local.y + sealH * 0.36));
        sealCharRef.current.setAttribute("font-size", String(sealH * 1.05));
      }

      // --- Frames ---------------------------------------------------------
      STEPS.forEach((s, i) => {
        const el = frameRefs.current[i];
        const r = rects.get(s.step);
        if (!el || !r) return;
        const pad = 6;
        el.style.transform = `translate3d(${r.x - pad}px, ${r.y - pad}px, 0)`;
        el.style.width = `${r.width + pad * 2}px`;
        el.style.height = `${r.height + pad * 2}px`;
      });

      // --- Choreography ---------------------------------------------------
      const events: Timed[] = [];
      const plans: Seg[][] = [];
      const teams: number[][] = STEPS.map(() => []);
      let next = 0;
      STEPS.forEach((s, si) => {
        const size = mobile ? s.teamMobile : s.team;
        for (let k = 0; k < size && next < count; k++) teams[si].push(next++);
      });
      // Any extra cursors help the headline team.
      while (next < count) teams[1].push(next++);

      const lastStep = STEPS.length - 1;
      const lastWorkEnd = STEP_START + lastStep * STEP_GAP + FLY + WORK[STEPS[lastStep].kind];

      const anchors = (kind: Kind, r: DOMRect, j: number, n: number): [Vec, Vec] => {
        const f = (j + 0.5) / n;
        switch (kind) {
          case "drag": {
            const x = r.left + r.width * (0.16 + 0.68 * f);
            return [{ x, y: r.bottom - 36 }, { x, y: r.bottom - 8 }];
          }
          case "draw": {
            const y = r.top + r.height * (0.18 + 0.64 * f);
            return [
              { x: r.left - 6, y },
              { x: r.left + Math.min(r.width, vw - r.left) * 0.96, y },
            ];
          }
          case "resize": {
            const corners: Array<[number, number]> = [
              [0, 0],
              [1, 1],
              [1, 0],
              [0, 1],
            ];
            const [cx, cy] = corners[j % 4];
            const at = { x: r.left + r.width * cx, y: r.top + r.height * cy };
            const inset = { x: (cx ? -1 : 1) * r.width * 0.06, y: (cy ? -1 : 1) * r.height * 0.06 };
            return [{ x: at.x + inset.x, y: at.y + inset.y }, at];
          }
          case "click":
          default: {
            const p = { x: r.left + Math.min(r.width, 420) * (0.18 + 0.5 * f), y: r.top + 26 };
            return [p, { x: p.x + 2, y: p.y + 2 }];
          }
        }
      };

      const startPts: Vec[] = Array.from({ length: count }, (_, i) => {
        const edge = i % 4;
        if (edge === 0) return { x: rnd() * vw, y: -50 };
        if (edge === 1) return { x: vw + 50, y: rnd() * vh };
        if (edge === 2) return { x: rnd() * vw, y: vh + 50 };
        return { x: -50, y: rnd() * vh };
      });

      for (let i = 0; i < count; i++) {
        const segs: Seg[] = [];
        const p0 = i / count;
        const onSeal = sealPoint(p0, sealC, sealH);
        const enterDelay = i * 28;
        segs.push({
          t0: enterDelay,
          t1: ENTER_END,
          from: startPts[i],
          to: onSeal,
          ctrl: { x: (startPts[i].x + sealC.x) / 2 + (rnd() - 0.5) * 220, y: (startPts[i].y + sealC.y) / 2 + (rnd() - 0.5) * 220 },
          s0: 0.8,
          s1: 1,
          ease: easeOut,
        });
        segs.push({
          t0: ENTER_END,
          t1: ORBIT_END,
          from: onSeal,
          to: sealPoint(p0 + 0.5, sealC, sealH),
          orbit: { p0, p1: p0 + 0.5 },
          s0: 1,
          s1: 1,
          ease: easeInOut,
        });

        const si = teams.findIndex((t) => t.includes(i));
        const step = STEPS[si];
        const r = rects.get(step.step) ?? new DOMRect(vw * 0.2, vh * 0.3, vw * 0.4, 80);
        const team = teams[si];
        const j = team.indexOf(i);
        const [a0, a1] = anchors(step.kind, r, j, team.length);
        const A = clampV(a0);
        const B = clampV(a1);
        const flyStart = STEP_START + si * STEP_GAP + j * 30;
        const arrive = flyStart + FLY;
        const workEnd = arrive + WORK[step.kind];
        const from = sealPoint(p0 + 0.5, sealC, sealH);

        // Hold on the seal until this team's turn.
        segs.push({ t0: ORBIT_END, t1: flyStart, from, to: from, s0: 1, s1: 1, ease: linear });
        segs.push({
          t0: flyStart,
          t1: arrive,
          from,
          to: A,
          ctrl: { x: (from.x + A.x) / 2 + (rnd() - 0.5) * 160, y: (from.y + A.y) / 2 - 60 - rnd() * 80 },
          s0: 1,
          s1: 1,
          ease: easeInOut,
        });
        segs.push({ t0: arrive, t1: workEnd, from: A, to: B, s0: 0.84, s1: 0.84, ease: easeInOut });
        const idle = clampV({ x: B.x + (rnd() - 0.5) * 24, y: B.y + 10 + rnd() * 18 });
        const retireStart = Math.max(workEnd + 120, lastWorkEnd + 60 + i * RETIRE_STAGGER);
        segs.push({ t0: workEnd, t1: retireStart, from: B, to: idle, s0: 1, s1: 1, ease: easeOut });
        segs.push({
          t0: retireStart,
          t1: retireStart + RETIRE,
          from: idle,
          to: doorPt,
          ctrl: {
            x: doorPt.x + vw * (0.14 + rnd() * 0.12),
            y: doorPt.y - vh * (0.22 + rnd() * 0.14),
          },
          s0: 1,
          s1: 0.32,
          fadeOut: true,
          ease: easeInOut,
        });
        plans.push(segs);

        if (j === 0) {
          const frame = frameRefs.current[si];
          const target = targets().find((el) => Number(el.dataset.buildStep) === step.step);
          events.push({ t: arrive - 60, run: () => frame && (frame.dataset.state = "active") });
          events.push({ t: arrive, run: () => target?.setAttribute("data-built", "") });
          events.push({ t: workEnd + 140, run: () => frame && (frame.dataset.state = "done") });
        }
      }

      events.push({
        t: ORBIT_END,
        run: () =>
          frameRefs.current.forEach((el) => {
            if (el && el.dataset.state !== "active" && el.dataset.state !== "done") el.dataset.state = "idle";
          }),
      });
      // Build finished: hand the page back while the flock flies home.
      events.push({
        t: lastWorkEnd + 80,
        run: () => {
          targets().forEach((el) => el.setAttribute("data-built", ""));
          unlock();
          setIntroPhase("retiring");
        },
      });
      const end = Math.max(...plans.map((p) => p[p.length - 1].t1)) + 80;

      // --- Render loop -----------------------------------------------------
      const prevX = new Float32Array(count);
      const tilt = new Float32Array(count);
      const t0 = performance.now();

      const frame = (now: number) => {
        if (finished) return;
        const t = now - t0;

        for (let i = 0; i < count; i++) {
          const el = cursorRefs.current[i];
          if (!el) continue;
          const segs = plans[i];
          let seg = segs[segs.length - 1];
          for (const s of segs) {
            if (t < s.t1) {
              seg = s;
              break;
            }
          }
          const span = Math.max(1, seg.t1 - seg.t0);
          const raw = clamp01((t - seg.t0) / span);
          const e = seg.ease(raw);
          let p: Vec;
          if (seg.orbit) p = sealPoint(seg.orbit.p0 + (seg.orbit.p1 - seg.orbit.p0) * e, sealC, sealH);
          else if (seg.ctrl) p = bezier(seg.from, seg.ctrl, seg.to, e);
          else p = { x: seg.from.x + (seg.to.x - seg.from.x) * e, y: seg.from.y + (seg.to.y - seg.from.y) * e };
          const scale = seg.s0 + (seg.s1 - seg.s0) * e;
          let opacity = t < seg.t0 ? 0 : 1;
          if (seg === segs[0]) opacity = smoothstep(seg.t0, seg.t0 + 160, t);
          if (seg.fadeOut) opacity = 1 - smoothstep(0.72, 1, raw);
          if (t >= segs[segs.length - 1].t1) opacity = 0;

          const vx = p.x - prevX[i];
          prevX[i] = p.x;
          tilt[i] += (Math.max(-16, Math.min(16, vx * 0.9)) - tilt[i]) * 0.2;
          el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${tilt[i].toFixed(2)}deg) scale(${scale.toFixed(3)})`;
          el.style.opacity = String(opacity);
        }

        // Seal: draw, illuminate, disperse.
        if (seal && sealPathRef.current && sealCharRef.current) {
          const draw = smoothstep(SEAL_DRAW_START, ORBIT_END - 100, t);
          sealPathRef.current.style.strokeDashoffset = String(1 - draw);
          sealCharRef.current.style.opacity = String(smoothstep(1000, 1280, t));
          seal.style.opacity = String(smoothstep(250, 500, t) * (1 - smoothstep(ORBIT_END, ORBIT_END + 320, t)));
        }

        for (const ev of events) {
          if (!ev.done && t >= ev.t) {
            ev.done = true;
            ev.run();
          }
        }

        if (t >= end) complete(false);
        else raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    // Deferred one frame: survives React StrictMode's mount/unmount/mount and
    // lets the motion provider create Lenis first.
    startRaf = requestAnimationFrame(start);

    return () => {
      cancelAnimationFrame(startRaf);
      cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      skipHandlerRef.current = null;
      // If it never started (React StrictMode remount), the page stays pending
      // and the next mount starts it; if it was mid-flight, finish cleanly.
      if (started && !finished) complete(true);
    };
  }, [motionEnabled, lenisRef]);

  return (
    <div className="intro-layer pointer-events-none fixed inset-0 z-[90]">
      <div aria-hidden="true">
        {/* Logo seal traced by the swarm. */}
        <svg ref={sealRef} className="absolute" style={{ opacity: 0 }} width="0" height="0">
          <path
            ref={sealPathRef}
            fill="none"
            stroke="#C83E2B"
            strokeWidth="3"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
            style={{ filter: "drop-shadow(0 0 10px rgba(200,62,43,0.45))" }}
          />
          <text
            ref={sealCharRef}
            textAnchor="middle"
            fill="#C83E2B"
            fontWeight="900"
            style={{ opacity: 0, filter: "drop-shadow(0 0 14px rgba(200,62,43,0.5))" }}
          >
            墨
          </text>
        </svg>

        {STEPS.map((s, i) => (
          <div
            key={s.step}
            ref={(el) => {
              frameRefs.current[i] = el;
            }}
            className="build-frame"
            data-state="hidden"
          >
            <span className="build-frame-label">{s.label}</span>
            <span className="build-frame-handle -left-1 -top-1" />
            <span className="build-frame-handle -right-1 -top-1" />
            <span className="build-frame-handle -bottom-1 -left-1" />
            <span className="build-frame-handle -bottom-1 -right-1" />
          </div>
        ))}

        {CURSORS.map((c, i) => (
          <div
            key={c.name}
            ref={(el) => {
              cursorRefs.current[i] = el;
            }}
            className="absolute left-0 top-0 origin-top-left will-change-transform"
            style={{ opacity: 0 }}
          >
            <svg width="22" height="24" viewBox="0 0 22 24" className="block drop-shadow-[0_3px_4px_rgba(20,20,19,0.25)]">
              <path
                d="M2 1.5 L2 19.5 L7 15 L10.6 22.4 L14 20.8 L10.5 13.6 L17.5 13.2 Z"
                fill={c.color}
                stroke="#F4EFE6"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            <span
              className="absolute left-[14px] top-[19px] whitespace-nowrap rounded-[6px] px-1.5 py-[2px] text-[10px] font-extrabold tracking-[0.08em] text-washi shadow-sm"
              style={{ background: c.color }}
            >
              {c.name}
            </span>
          </div>
        ))}
      </div>

      <button
        ref={skipRef}
        type="button"
        onClick={() => skipHandlerRef.current?.()}
        className="intro-skip absolute bottom-4 right-4 inline-flex h-11 items-center gap-2 rounded-full border border-ink/15 bg-washi/90 px-5 text-xs font-bold uppercase tracking-[0.16em] text-ink shadow-lg backdrop-blur-md hover:bg-ink hover:text-washi sm:bottom-6 sm:right-6"
      >
        Skip intro <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
