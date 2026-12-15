"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/providers/MotionProvider";
import {
  HOUSE_OPEN_EVENT,
  markIntroSeen,
  markSiteBuilt,
  readIntroPhase,
  readSitePhase,
  setIntroPhase,
  setSitePhase,
} from "@/lib/intro";
import { mulberry32 } from "@/lib/maple";

/**
 * The builder cursors.
 *
 * 1. Hero intro (first visit per session): the swarm traces the ensō logo, builds the
 *    header and hero ([data-build-step]) while the page is locked, then waits at the fold.
 * 2. Scroll build: every [data-build-part] inside a [data-build-section] starts as a faint
 *    sketch. Two cursor teams fly to each part as it scrolls into view, in page order, and
 *    assemble it. Parts the visitor scrolls past are completed instantly — scroll is never
 *    blocked or hijacked.
 * 3. When the last part (the footer) is built, the flock flies home into the tiny house.
 *
 * One requestAnimationFrame loop writes transforms to refs. Cursor paths live in either
 * viewport space or page space (so cursors working on content scroll with it); target
 * rects are measured once when each task starts.
 */

const CURSORS = [
  { name: "FULLSTACK", color: "#C83E2B" },
  { name: "APPS", color: "#141413" },
  { name: "UI", color: "#D96B27" },
  { name: "DRONE", color: "#3E5C76" },
  { name: "PHOTO", color: "#7A4A5A" },
  { name: "MOTION", color: "#6B7F6A" },
  { name: "CODE", color: "#A9792A" },
  { name: "API", color: "#3F7470" },
  { name: "ROBOT", color: "#57534E" },
  { name: "INK", color: "#B4636A" },
] as const;

type Kind = "drag" | "draw" | "resize" | "click";

const STEPS: Array<{ step: number; label: string; kind: Kind; team: number; teamMobile: number }> = [
  { step: 1, label: "header.nav", kind: "drag", team: 3, teamMobile: 2 },
  { step: 2, label: "hero.title", kind: "draw", team: 3, teamMobile: 2 },
  { step: 3, label: "hero.portrait", kind: "resize", team: 2, teamMobile: 2 },
  { step: 4, label: "hero.cta", kind: "click", team: 2, teamMobile: 2 },
];

// Hero timeline (ms).
const ENTER_END = 700;
const ORBIT_END = 1400;
const SEAL_DRAW_START = 560;
const STEP_START = 1450;
const STEP_GAP = 400;
const FLY = 340;
const WORK: Record<Kind, number> = { drag: 360, draw: 520, resize: 400, click: 340 };
// Scroll build & retire (ms).
const PART_FLY = 420;
const PART_WORK = 380;
const RETIRE = 720;
const RETIRE_STAGGER = 45;

type Vec = { x: number; y: number };
type Space = "view" | "page";

type Seg = {
  t0: number;
  t1: number;
  space: Space;
  from: Vec;
  to: Vec;
  ctrl?: Vec;
  orbit?: { p0: number; p1: number; c: Vec; h: number };
  s0: number;
  s1: number;
  o0: number;
  o1: number;
  fadeOut?: boolean;
  ease: (t: number) => number;
};

type Pose = { x: number; y: number; space: Space; scale: number; opacity: number; idle: boolean };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const linear = (t: number) => t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The logo's ensō ring, parameterised 0..1 starting top-right like a brush stroke. */
function sealPoint(p: number, c: Vec, h: number): Vec {
  const th = p * Math.PI * 2 - Math.PI / 3;
  return { x: c.x + h * Math.cos(th), y: c.y + h * Math.sin(th) };
}

function bezier(a: Vec, c: Vec, b: Vec, t: number): Vec {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

function evalSeg(seg: Seg, t: number): Pose {
  const raw = clamp01((t - seg.t0) / Math.max(1, seg.t1 - seg.t0));
  const e = seg.ease(raw);
  let p: Vec;
  if (seg.orbit) p = sealPoint(seg.orbit.p0 + (seg.orbit.p1 - seg.orbit.p0) * e, seg.orbit.c, seg.orbit.h);
  else if (seg.ctrl) p = bezier(seg.from, seg.ctrl, seg.to, e);
  else p = { x: seg.from.x + (seg.to.x - seg.from.x) * e, y: seg.from.y + (seg.to.y - seg.from.y) * e };
  let opacity = seg.o0 + (seg.o1 - seg.o0) * e;
  if (seg.fadeOut) opacity *= 1 - smoothstep(0.72, 1, raw);
  return { x: p.x, y: p.y, space: seg.space, scale: seg.s0 + (seg.s1 - seg.s0) * e, opacity, idle: raw >= 1 };
}

export function CursorBuilderIntro() {
  const { motionEnabled, lenisRef } = useMotion();
  const cursorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
  const sealRef = useRef<SVGSVGElement>(null);
  const sealPathRef = useRef<SVGPathElement>(null);
  const sealCharRef = useRef<SVGImageElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const skipHandlerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const heroPending = readIntroPhase() !== "done";
    const sitePending = readSitePhase() !== "done";
    if (!heroPending && !sitePending) return;

    const heroTargets = () => Array.from(document.querySelectorAll<HTMLElement>("[data-build-step]"));
    const allParts = () => Array.from(document.querySelectorAll<HTMLElement>("[data-build-section] [data-build-part]"));
    const lockables = () =>
      [document.getElementById("main"), document.getElementById("site-header")].filter(Boolean) as HTMLElement[];

    let raf = 0;
    let startRaf = 0;
    let started = false;
    let finished = false;
    let locked = false;
    let io: IntersectionObserver | null = null;
    const timers: number[] = [];

    /* ---------------- Locking (hero only) ---------------- */
    const preventScroll = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const SCROLL_KEYS = new Set([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finishAll();
        return;
      }
      if (SCROLL_KEYS.has(e.key) && e.target !== skipRef.current) e.preventDefault();
    };
    const lock = () => {
      locked = true;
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
    };
    const unlock = () => {
      if (!locked) return;
      locked = false;
      lockables().forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("wheel", preventScroll, { capture: true });
      window.removeEventListener("touchmove", preventScroll, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      lenisRef.current?.start();
    };

    /* ---------------- Completion ---------------- */
    const revealPart = (part: HTMLElement) => {
      part.removeAttribute("data-part-active");
      part.setAttribute("data-part-built", "");
      const section = part.closest<HTMLElement>("[data-build-section]");
      if (section && !section.hasAttribute("data-built")) {
        const pending = section.querySelector("[data-build-part]:not([data-part-built])");
        if (!pending) section.setAttribute("data-built", "");
      }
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

    /** Skip / motion off / unmount: finish every build immediately. */
    function finishAll() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(startRaf);
      io?.disconnect();
      unlock();
      hideOverlay();
      heroTargets().forEach((el) => el.setAttribute("data-built", ""));
      allParts().forEach(revealPart);
      markIntroSeen();
      markSiteBuilt();
      const softly = started && readIntroPhase() !== "done";
      setSitePhase("done");
      if (softly) {
        // Let hero skeletons fade into place before dropping the intro styles.
        setIntroPhase("retiring");
        timers.push(window.setTimeout(() => setIntroPhase("done"), 650));
      } else {
        setIntroPhase("done");
      }
    }

    skipHandlerRef.current = () => finishAll();

    if (!motionEnabled) {
      finishAll();
      return () => {
        skipHandlerRef.current = null;
      };
    }

    /* ---------------- Engine ---------------- */
    const start = () => {
      started = true;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const count = mobile ? 8 : CURSORS.length;
      const rnd = mulberry32((Math.random() * 1e9) | 0);
      const T0 = performance.now();
      const now = () => performance.now() - T0;
      const clampX = (x: number) => Math.min(vw - 14, Math.max(14, x));
      const clampV = (v: Vec): Vec => ({ x: clampX(v.x), y: Math.min(vh - 14, Math.max(14, v.y)) });

      const plans: Seg[][] = Array.from({ length: count }, () => []);
      const tilt = new Float32Array(count);
      const prevX = new Float32Array(count);
      const events: Array<{ t: number; run: () => void; done?: boolean }> = [];
      const at = (t: number, run: () => void) => events.push({ t, run });

      const pose = (i: number, t: number): Pose => {
        const segs = plans[i];
        let current: Seg | undefined;
        for (const s of segs) if (s.t0 <= t) current = s;
        if (!current) {
          const first = segs[0];
          return first
            ? { ...evalSeg(first, first.t0), opacity: 0, idle: false }
            : { x: -60, y: -60, space: "view", scale: 1, opacity: 0, idle: true };
        }
        return evalSeg(current, t);
      };
      /** Current position of cursor i, converted into `space`. */
      const posIn = (i: number, t: number, space: Space): Pose => {
        const p = pose(i, t);
        if (p.space === space) return p;
        const sy = window.scrollY;
        return { ...p, y: space === "page" ? p.y + sy : p.y - sy, space };
      };
      /** Replace cursor i's future with a fresh path starting from where it is now. */
      const replan = (i: number, segs: Seg[]) => {
        plans[i] = segs;
      };

      const doorPoint = (): Vec => {
        const door = document.querySelector("[data-tiny-house-door]")?.getBoundingClientRect();
        return door ? { x: door.x + door.width / 2, y: door.y + door.height * 0.7 } : { x: 40, y: vh - 40 };
      };

      /* ----- Phase 3: retire into the house ----- */
      let retiring = false;
      const retire = (t: number) => {
        if (retiring) return;
        retiring = true;
        io?.disconnect();
        window.dispatchEvent(new Event(HOUSE_OPEN_EVENT));
        // Wait for the house to slide out of the wall, then fly in through the door.
        at(t + 420, () => {
          const t1 = now();
          const door = doorPoint();
          let end = t1;
          for (let i = 0; i < count; i++) {
            const p = posIn(i, t1, "view");
            const s0 = t1 + i * RETIRE_STAGGER;
            const ctrl = { x: door.x + vw * (0.12 + rnd() * 0.12), y: door.y - vh * (0.2 + rnd() * 0.14) };
            replan(i, [
              { t0: t1, t1: s0, space: "view", from: p, to: p, s0: p.scale, s1: 1, o0: p.opacity, o1: p.opacity, ease: linear },
              { t0: s0, t1: s0 + RETIRE, space: "view", from: p, to: door, ctrl, s0: 1, s1: 0.3, o0: 1, o1: 1, fadeOut: true, ease: easeInOut },
            ]);
            end = Math.max(end, s0 + RETIRE);
          }
          at(end + 80, () => {
            markIntroSeen();
            markSiteBuilt();
            setSitePhase("done");
            finished = true;
            cancelAnimationFrame(raf);
            hideOverlay();
          });
        });
      };

      /* ----- Phase 2: scroll-triggered part building ----- */
      type PartState = { eligible: boolean; passed: boolean; done: boolean };
      const states = new Map<HTMLElement, PartState>();
      let queue: HTMLElement[] = [];
      const teams = [0, 1].map((k) => ({ busy: false, members: [] as number[], k }));
      for (let i = 0; i < count; i++) teams[i % 2].members.push(i);
      const activeTasks: Array<{ part: HTMLElement; team: (typeof teams)[number] }> = [];
      let siteRunning = false;

      const completePart = (part: HTMLElement) => {
        const st = states.get(part);
        if (st) st.done = true;
        revealPart(part);
      };

      const startTask = (part: HTMLElement, team: (typeof teams)[number], t: number) => {
        team.busy = true;
        activeTasks.push({ part, team });
        part.setAttribute("data-part-active", "");
        const r = part.getBoundingClientRect();
        const sy = window.scrollY;
        const top = r.top + sy;
        const n = team.members.length;
        let lastEnd = t;
        let firstArrive = Infinity;
        team.members.forEach((i, j) => {
          const p = posIn(i, t, "page");
          const f = (j + 0.5) / n;
          const A: Vec = {
            x: clampX(r.left + r.width * (0.1 + 0.8 * f)),
            y: top + Math.min(r.height * 0.3, 34) + (j % 2) * Math.min(r.height * 0.35, 60),
          };
          const B: Vec = { x: clampX(A.x + 30 + rnd() * 34), y: A.y + 4 + rnd() * 8 };
          const t1 = t + j * 35;
          const arrive = t1 + PART_FLY;
          const workEnd = arrive + PART_WORK;
          const ctrl = { x: (p.x + A.x) / 2 + (rnd() - 0.5) * 180, y: Math.min(p.y, A.y) - 40 - rnd() * 60 };
          replan(i, [
            { t0: t, t1, space: "page", from: p, to: p, s0: p.scale, s1: 1, o0: p.opacity, o1: p.opacity, ease: linear },
            { t0: t1, t1: arrive, space: "page", from: p, to: A, ctrl, s0: 1, s1: 1, o0: p.opacity, o1: 1, ease: easeInOut },
            { t0: arrive, t1: workEnd, space: "page", from: A, to: B, s0: 0.84, s1: 0.84, o0: 1, o1: 1, ease: easeInOut },
            { t0: workEnd, t1: workEnd + 260, space: "page", from: B, to: { x: B.x + 6, y: B.y + 14 }, s0: 0.92, s1: 1, o0: 1, o1: 1, ease: easeOut },
          ]);
          firstArrive = Math.min(firstArrive, arrive);
          lastEnd = Math.max(lastEnd, workEnd);
        });
        at(firstArrive, () => completePart(part));
        at(lastEnd + 40, () => {
          team.busy = false;
          const idx = activeTasks.findIndex((a) => a.part === part);
          if (idx >= 0) activeTasks.splice(idx, 1);
        });
      };

      const beginSite = () => {
        if (!sitePending) {
          retire(now());
          return;
        }
        setSitePhase("active");
        siteRunning = true;
        queue = allParts().filter((p) => !p.hasAttribute("data-part-built"));
        queue.forEach((p) => states.set(p, { eligible: false, passed: false, done: false }));
        io = new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              const st = states.get(e.target as HTMLElement);
              if (!st) continue;
              st.eligible = e.isIntersecting;
              st.passed = !e.isIntersecting && e.boundingClientRect.bottom < 0;
            }
          },
          { rootMargin: "0px 0px -12% 0px" },
        );
        queue.forEach((p) => io!.observe(p));
      };

      const schedule = (t: number) => {
        if (!siteRunning || retiring) return;
        // Scrolled past while building or waiting: finish instantly, never leave content hidden.
        for (const task of activeTasks) {
          const st = states.get(task.part);
          if (st && st.passed && !st.done) completePart(task.part);
        }
        // A jump (fast fling, nav link, End key) can carry a part from below the screen to
        // above it without it ever intersecting, so the observer never reports it. Anything
        // still queued *before* the first on-screen part in page order has been passed too.
        const firstVisible = queue.findIndex((p) => states.get(p)!.eligible);
        queue = queue.filter((p, idx) => {
          const st = states.get(p)!;
          if (st.done) return false;
          if (st.passed || (firstVisible > 0 && idx < firstVisible && !st.eligible)) {
            completePart(p);
            return false;
          }
          return true;
        });
        // Start the earliest parts that are on screen, in page order.
        while (true) {
          const team = teams.find((tm) => !tm.busy);
          if (!team) break;
          const idx = queue.findIndex((p) => states.get(p)!.eligible);
          if (idx < 0) break;
          const [part] = queue.splice(idx, 1);
          startTask(part, team, t);
        }
        if (!queue.length && !activeTasks.length) {
          siteRunning = false;
          retire(t);
        }
      };

      /* ----- Phase 1: hero intro ----- */
      if (heroPending) {
        setIntroPhase("building");
        lock();
        const rects = new Map<number, DOMRect>();
        heroTargets().forEach((el) => {
          const step = Number(el.dataset.buildStep);
          const r = el.getBoundingClientRect();
          // Undo the skeleton offsets so frames sit where each section lands.
          if (step === 1) rects.set(step, new DOMRect(r.x, r.y + 28, r.width, r.height));
          else if (step === 4) rects.set(step, new DOMRect(r.x, r.y - 18, r.width, r.height));
          else if (step === 3) {
            const w = r.width / 0.94;
            const h = r.height / 0.94;
            rects.set(step, new DOMRect(r.x - (w - r.width) / 2, r.y - (h - r.height) / 2, w, h));
          } else rects.set(step, r);
        });

        // Seal geometry.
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
          // The ring in logo.png spans ~94% of the image, so size it to sit on the traced circle.
          const size = sealH * 2.13;
          sealCharRef.current.setAttribute("x", String(local.x - size / 2));
          sealCharRef.current.setAttribute("y", String(local.y - size / 2));
          sealCharRef.current.setAttribute("width", String(size));
          sealCharRef.current.setAttribute("height", String(size));
        }

        // Wireframe frames.
        STEPS.forEach((s, i) => {
          const el = frameRefs.current[i];
          const r = rects.get(s.step);
          if (!el || !r) return;
          const pad = 6;
          el.style.transform = `translate3d(${r.x - pad}px, ${r.y - pad}px, 0)`;
          el.style.width = `${r.width + pad * 2}px`;
          el.style.height = `${r.height + pad * 2}px`;
        });

        // Teams per hero step.
        const heroTeams: number[][] = STEPS.map(() => []);
        let next = 0;
        STEPS.forEach((s, si) => {
          const size = mobile ? s.teamMobile : s.team;
          for (let k = 0; k < size && next < count; k++) heroTeams[si].push(next++);
        });
        while (next < count) heroTeams[1].push(next++);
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
              return [{ x: r.left - 6, y }, { x: r.left + Math.min(r.width, vw - r.left) * 0.96, y }];
            }
            case "resize": {
              const corners: Array<[number, number]> = [
                [0, 0],
                [1, 1],
                [1, 0],
                [0, 1],
              ];
              const [cx, cy] = corners[j % 4];
              const c = { x: r.left + r.width * cx, y: r.top + r.height * cy };
              const inset = { x: (cx ? -1 : 1) * r.width * 0.06, y: (cy ? -1 : 1) * r.height * 0.06 };
              return [{ x: c.x + inset.x, y: c.y + inset.y }, c];
            }
            case "click":
            default: {
              const p = { x: r.left + Math.min(r.width, 420) * (0.18 + 0.5 * f), y: r.top + 26 };
              return [p, { x: p.x + 2, y: p.y + 2 }];
            }
          }
        };

        for (let i = 0; i < count; i++) {
          const edge = i % 4;
          const startPt =
            edge === 0
              ? { x: rnd() * vw, y: -50 }
              : edge === 1
                ? { x: vw + 50, y: rnd() * vh }
                : edge === 2
                  ? { x: rnd() * vw, y: vh + 50 }
                  : { x: -50, y: rnd() * vh };
          const p0 = i / count;
          const onSeal = sealPoint(p0, sealC, sealH);
          const afterOrbit = sealPoint(p0 + 0.5, sealC, sealH);
          const si = heroTeams.findIndex((tm) => tm.includes(i));
          const step = STEPS[si];
          const r = rects.get(step.step) ?? new DOMRect(vw * 0.2, vh * 0.3, vw * 0.4, 80);
          const team = heroTeams[si];
          const j = team.indexOf(i);
          const [a0, a1] = anchors(step.kind, r, j, team.length);
          const A = clampV(a0);
          const B = clampV(a1);
          const flyStart = STEP_START + si * STEP_GAP + j * 30;
          const arrive = flyStart + FLY;
          const workEnd = arrive + WORK[step.kind];
          // Wait for the scroll build at the fold (page space: they scroll away with the hero).
          const wait: Vec = { x: clampX(vw * (0.12 + 0.76 * ((i + 0.5) / count)) + (rnd() - 0.5) * 30), y: vh - 70 - rnd() * 60 };

          plans[i] = [
            {
              t0: i * 28,
              t1: ENTER_END,
              space: "view",
              from: startPt,
              to: onSeal,
              ctrl: { x: (startPt.x + sealC.x) / 2 + (rnd() - 0.5) * 220, y: (startPt.y + sealC.y) / 2 + (rnd() - 0.5) * 220 },
              s0: 0.8,
              s1: 1,
              o0: 0,
              o1: 1,
              ease: easeOut,
            },
            { t0: ENTER_END, t1: ORBIT_END, space: "view", from: onSeal, to: afterOrbit, orbit: { p0, p1: p0 + 0.5, c: sealC, h: sealH }, s0: 1, s1: 1, o0: 1, o1: 1, ease: easeInOut },
            { t0: ORBIT_END, t1: flyStart, space: "view", from: afterOrbit, to: afterOrbit, s0: 1, s1: 1, o0: 1, o1: 1, ease: linear },
            {
              t0: flyStart,
              t1: arrive,
              space: "view",
              from: afterOrbit,
              to: A,
              ctrl: { x: (afterOrbit.x + A.x) / 2 + (rnd() - 0.5) * 160, y: (afterOrbit.y + A.y) / 2 - 60 - rnd() * 80 },
              s0: 1,
              s1: 1,
              o0: 1,
              o1: 1,
              ease: easeInOut,
            },
            { t0: arrive, t1: workEnd, space: "view", from: A, to: B, s0: 0.84, s1: 0.84, o0: 1, o1: 1, ease: easeInOut },
            {
              t0: Math.max(workEnd, lastWorkEnd - 200),
              t1: Math.max(workEnd, lastWorkEnd - 200) + 600,
              space: "page",
              from: B,
              to: wait,
              ctrl: { x: (B.x + wait.x) / 2, y: Math.max(B.y, wait.y) + 40 },
              s0: 1,
              s1: 0.9,
              o0: 1,
              o1: 0.9,
              ease: easeInOut,
            },
          ];

          if (j === 0) {
            const frame = frameRefs.current[si];
            const target = heroTargets().find((el) => Number(el.dataset.buildStep) === step.step);
            at(arrive - 60, () => frame && (frame.dataset.state = "active"));
            at(arrive, () => target?.setAttribute("data-built", ""));
            at(workEnd + 140, () => frame && (frame.dataset.state = "done"));
          }
        }
        at(ORBIT_END, () =>
          frameRefs.current.forEach((el) => {
            if (el && el.dataset.state !== "active" && el.dataset.state !== "done") el.dataset.state = "idle";
          }),
        );
        // Hero finished: hand the page back and start the scroll build.
        at(lastWorkEnd + 80, () => {
          heroTargets().forEach((el) => el.setAttribute("data-built", ""));
          unlock();
          markIntroSeen();
          setIntroPhase("retiring");
          timers.push(window.setTimeout(() => setIntroPhase("done"), 700));
          beginSite();
        });

        // Seal animation is driven from the loop below.
        sealFrame = (t: number) => {
          if (!seal || !sealPathRef.current || !sealCharRef.current) return;
          sealPathRef.current.style.strokeDashoffset = String(1 - smoothstep(SEAL_DRAW_START, ORBIT_END - 100, t));
          sealCharRef.current.style.opacity = String(smoothstep(1000, 1280, t));
          seal.style.opacity = String(smoothstep(250, 500, t) * (1 - smoothstep(ORBIT_END, ORBIT_END + 320, t)));
        };
      } else {
        // Returning mid-build: the builders wake up inside the house.
        const door = doorPoint();
        for (let i = 0; i < count; i++) {
          plans[i] = [{ t0: 0, t1: 1, space: "view", from: door, to: door, s0: 0.4, s1: 0.4, o0: 0, o1: 0, ease: linear }];
        }
        beginSite();
      }

      /* ----- Render loop ----- */
      const frame = () => {
        if (finished) return;
        const t = now();

        for (const ev of events) {
          if (!ev.done && t >= ev.t) {
            ev.done = true;
            ev.run();
            if (finished) return;
          }
        }
        schedule(t);
        sealFrame?.(t);

        const sy = window.scrollY;
        for (let i = 0; i < count; i++) {
          const el = cursorRefs.current[i];
          if (!el) continue;
          const p = pose(i, t);
          let y = p.space === "page" ? p.y - sy : p.y;
          if (p.idle && p.opacity > 0) y += Math.sin(t / 520 + i * 1.7) * 3;
          const vx = p.x - prevX[i];
          prevX[i] = p.x;
          tilt[i] += (Math.max(-16, Math.min(16, vx * 0.9)) - tilt[i]) * 0.2;
          el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt[i].toFixed(2)}deg) scale(${p.scale.toFixed(3)})`;
          el.style.opacity = p.opacity.toFixed(3);
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    let sealFrame: ((t: number) => void) | null = null;

    // Deferred one frame: survives React StrictMode's mount/unmount/mount and
    // lets the motion provider create Lenis first.
    startRaf = requestAnimationFrame(start);

    return () => {
      cancelAnimationFrame(startRaf);
      cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      skipHandlerRef.current = null;
      // Never started (StrictMode remount): the next mount starts it. Mid-flight: finish cleanly.
      if (started && !finished) finishAll();
      io?.disconnect();
      unlock();
    };
  }, [motionEnabled, lenisRef]);

  return (
    <div className="intro-layer pointer-events-none fixed inset-0 z-[90]">
      <div aria-hidden="true">
        {/* Logo traced by the swarm. */}
        <svg ref={sealRef} className="absolute" style={{ opacity: 0 }} width="0" height="0">
          <path
            ref={sealPathRef}
            fill="none"
            stroke="#141413"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
            style={{ filter: "drop-shadow(0 0 8px rgba(200,62,43,0.35))" }}
          />
          <image
            ref={sealCharRef}
            href="/images/logo.png"
            preserveAspectRatio="xMidYMid meet"
            style={{ opacity: 0, filter: "drop-shadow(0 0 16px rgba(200,62,43,0.35))" }}
          />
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
