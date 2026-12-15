"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotion } from "@/components/providers/MotionProvider";

/**
 * Scroll-driven exploded view of a custom FPV quad, drawn as seven SVG layers
 * in an isometric projection. Assembled at 0% scroll, fully exploded at 100%.
 * Motion off → a static Assembled / Exploded toggle.
 */

/* ------------------------------------------------------------------ */
/* Isometric geometry (computed once at module load)                   */
/* ------------------------------------------------------------------ */

const CX = 400;
const CY = 380;
const COS = 0.866;
const SIN = 0.5;
const R = 165; // arm length

type P3 = [number, number, number]; // plane x, plane z, height

const iso = ([px, pz, h]: P3): [number, number] => [CX + (px - pz) * COS, CY + (px + pz) * SIN - h];
const f = (n: number) => n.toFixed(1);
const poly = (pts: P3[]) => pts.map((p, i) => `${i ? "L" : "M"}${f(iso(p)[0])} ${f(iso(p)[1])}`).join("") + "Z";

/** Axis-aligned box: returns top face and the two visible side faces. */
function box(px: number, pz: number, w: number, d: number, h0: number, h1: number) {
  return {
    top: poly([
      [px - w, pz - d, h1],
      [px + w, pz - d, h1],
      [px + w, pz + d, h1],
      [px - w, pz + d, h1],
    ]),
    right: poly([
      [px + w, pz - d, h1],
      [px + w, pz + d, h1],
      [px + w, pz + d, h0],
      [px + w, pz - d, h0],
    ]),
    front: poly([
      [px - w, pz + d, h1],
      [px + w, pz + d, h1],
      [px + w, pz + d, h0],
      [px - w, pz + d, h0],
    ]),
  };
}

/** Horizontal circle → ellipse. */
const isoCircle = (px: number, pz: number, h: number, r: number) => {
  const [x, y] = iso([px, pz, h]);
  return { cx: x, cy: y, rx: r * 1.2247, ry: r * 0.7071 };
};

/** Vertical cylinder silhouette (side band between two ellipses). */
function cylinder(px: number, pz: number, h0: number, h1: number, r: number) {
  const b = isoCircle(px, pz, h0, r);
  const t = isoCircle(px, pz, h1, r);
  const side = `M${f(t.cx - t.rx)} ${f(t.cy)}L${f(b.cx - b.rx)} ${f(b.cy)}A${f(b.rx)} ${f(b.ry)} 0 0 0 ${f(b.cx + b.rx)} ${f(b.cy)}L${f(t.cx + t.rx)} ${f(t.cy)}Z`;
  return { side, top: t, bottom: b };
}

const MOTORS: Array<[number, number]> = [
  [R, 0],
  [0, R],
  [-R, 0],
  [0, -R],
];

// Arms of the bottom frame (tapered plates from centre to each motor).
const ARMS = MOTORS.map(([mx, mz]) => {
  const len = Math.hypot(mx, mz);
  const ux = mx / len;
  const uz = mz / len;
  const vx = -uz;
  const vz = ux;
  const w0 = 26;
  const w1 = 17;
  const at = (s: number, w: number, h: number): P3 => [ux * s + vx * w, uz * s + vz * w, h];
  return {
    top: poly([at(30, -w0, 6), at(len, -w1, 6), at(len, w1, 6), at(30, w0, 6)]),
    edge: poly([at(30, w0, 6), at(len, w1, 6), at(len, w1, 0), at(30, w0, 0)]),
  };
});

const PLATE = poly([
  [-56, -56, 6],
  [56, -56, 6],
  [56, 56, 6],
  [-56, 56, 6],
]);
const PLATE_EDGE_R = poly([
  [56, -56, 6],
  [56, 56, 6],
  [56, 56, 0],
  [56, -56, 0],
]);
const PLATE_EDGE_F = poly([
  [-56, 56, 6],
  [56, 56, 6],
  [56, 56, 0],
  [-56, 56, 0],
]);

const MOTOR_CYL = MOTORS.map(([x, z]) => ({ base: cylinder(x, z, 6, 12, 20), bell: cylinder(x, z, 12, 34, 18), at: [x, z] as const }));

/** Two-blade propeller as a pair of slim blades in the motor's plane. */
function propBlades(mx: number, mz: number, h: number, angle: number) {
  const blade = (a: number) => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pt = (s: number, w: number): P3 => [mx + ca * s - sa * w, mz + sa * s + ca * w, h];
    return poly([pt(8, -5), pt(36, -10), pt(68, -6), pt(74, 0), pt(66, 5), pt(30, 7), pt(8, 5)]);
  };
  return [blade(angle), blade(angle + Math.PI)];
}
const PROPS = MOTORS.map(([x, z], i) => ({ blades: propBlades(x, z, 40, 0.5 + i * 0.9), disc: isoCircle(x, z, 40, 76), hub: isoCircle(x, z, 40, 9) }));

const BATTERY = box(0, 0, 62, 34, -44, -12);
const STRAP = {
  top: poly([
    [-9, -36, -11],
    [9, -36, -11],
    [9, 36, -11],
    [-9, 36, -11],
  ]),
  front: poly([
    [-9, 36, -11],
    [9, 36, -11],
    [9, 36, -46],
    [-9, 36, -46],
  ]),
};
const ESC = box(0, 0, 34, 34, 14, 18);
const FC = box(0, 0, 30, 30, 30, 34);
const STANDOFFS = [
  [-26, -26],
  [26, -26],
  [26, 26],
  [-26, 26],
].map(([x, z]) => cylinder(x, z, 6, 30, 3));
const CAP = cylinder(-20, 30, 18, 34, 6);
const CAM = box(40, 40, 14, 14, 36, 62);
const CAM_LENS = iso([54, 54, 49]);
const VTX = box(-34, -30, 18, 13, 40, 44);
const ANTENNA = { from: iso([-44, -38, 44]), to: iso([-60, -54, 120]) };
const TOP_PLATE = box(0, 0, 58, 58, 66, 70);
const TOP_HOLES = [
  [-36, -36],
  [36, -36],
  [36, 36],
  [-36, 36],
].map(([x, z]) => isoCircle(x, z, 70, 5));
const CAM_SIDES = [
  poly([
    [26, 54, 70],
    [54, 54, 70],
    [54, 54, 36],
    [26, 54, 36],
  ]),
  poly([
    [54, 26, 70],
    [54, 54, 70],
    [54, 54, 36],
    [54, 26, 36],
  ]),
];

/* ------------------------------------------------------------------ */
/* Layers                                                              */
/* ------------------------------------------------------------------ */

type Layer = {
  id: string;
  label: string;
  detail: string;
  /** Explode offsets in SVG units at 100%. */
  dx: number;
  dy: number;
  rot: number;
  /** Leader line anchor in assembled coordinates, and which side the label sits. */
  anchor: [number, number];
  side: "left" | "right";
};

// Bottom to top (DOM order); explosion spreads them apart vertically.
export const DRONE_LAYERS: Layer[] = [
  { id: "battery", label: "LiPo battery & strap", detail: "6S 1300mAh, strapped under the frame", dx: -12, dy: 150, rot: 2, anchor: [470, 470], side: "right" },
  { id: "frame", label: "Carbon chassis", detail: "5-inch true-X bottom plate & arms", dx: 6, dy: 36, rot: -1, anchor: [300, 430], side: "left" },
  { id: "motors", label: "Brushless motors", detail: "2207 · 1950KV, four corners", dx: 0, dy: -24, rot: 0, anchor: [538, 390], side: "right" },
  { id: "stack", label: "Flight controller stack", detail: "F7 flight controller over a 4-in-1 ESC", dx: -8, dy: -92, rot: 1.5, anchor: [360, 345], side: "left" },
  { id: "camera", label: "FPV camera & VTX", detail: "Low-latency camera, video transmitter", dx: 16, dy: -150, rot: -2, anchor: [452, 375], side: "right" },
  { id: "top", label: "Top plate & cam mount", detail: "Carbon top plate, side camera cage", dx: -10, dy: -212, rot: 2, anchor: [340, 330], side: "left" },
  { id: "props", label: "Propellers", detail: "5.1-inch tri-tone two-blades", dx: 0, dy: -300, rot: -3, anchor: [538, 300], side: "right" },
];

const INK = "#141413";
const CARBON = "#262523";
const CARBON_TOP = "#33312E";

function LayerArt({ id }: { id: string }) {
  switch (id) {
    case "battery":
      return (
        <g>
          <path d={BATTERY.right} fill="#3A3936" stroke={INK} strokeWidth="1.6" />
          <path d={BATTERY.front} fill="#2B2A27" stroke={INK} strokeWidth="1.6" />
          <path d={BATTERY.top} fill="#57534E" stroke={INK} strokeWidth="1.6" />
          <path d={STRAP.top} fill="#C83E2B" stroke={INK} strokeWidth="1.2" />
          <path d={STRAP.front} fill="#A8331F" stroke={INK} strokeWidth="1.2" />
          <path d={poly([[34, 34, -18], [58, 34, -18], [58, 34, -26], [34, 34, -26]])} fill="#D96B27" opacity="0.9" />
          <path d={`M${f(iso([-62, 20, -30])[0])} ${f(iso([-62, 20, -30])[1])} q -18 6 -26 22`} fill="none" stroke="#C83E2B" strokeWidth="3" strokeLinecap="round" />
          <path d={`M${f(iso([-62, 8, -30])[0])} ${f(iso([-62, 8, -30])[1])} q -18 6 -24 26`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "frame":
      return (
        <g>
          {ARMS.map((a, i) => (
            <path key={`e${i}`} d={a.edge} fill={INK} />
          ))}
          <path d={PLATE_EDGE_R} fill={INK} />
          <path d={PLATE_EDGE_F} fill={INK} />
          {ARMS.map((a, i) => (
            <path key={`t${i}`} d={a.top} fill={CARBON_TOP} stroke={INK} strokeWidth="1.4" />
          ))}
          <path d={PLATE} fill={CARBON_TOP} stroke={INK} strokeWidth="1.4" />
          <path d={PLATE} fill="url(#carbon-weave)" />
          {ARMS.map((a, i) => (
            <path key={`w${i}`} d={a.top} fill="url(#carbon-weave)" />
          ))}
          {MOTORS.map(([x, z], i) => {
            const c = isoCircle(x, z, 6, 22);
            return <ellipse key={i} {...c} fill={CARBON} stroke={INK} strokeWidth="1.4" />;
          })}
        </g>
      );
    case "motors":
      return (
        <g>
          {MOTOR_CYL.map((m, i) => (
            <g key={i}>
              <path d={m.base.side} fill="#2B2A27" stroke={INK} strokeWidth="1.2" />
              <ellipse {...m.base.top} fill="#3A3936" stroke={INK} strokeWidth="1" />
              <path d={m.bell.side} fill="#D96B27" stroke={INK} strokeWidth="1.4" />
              <ellipse {...m.bell.top} fill="#E58A4C" stroke={INK} strokeWidth="1.4" />
              {[-0.5, 0, 0.5].map((o) => (
                <line
                  key={o}
                  x1={m.bell.top.cx + o * m.bell.top.rx}
                  y1={m.bell.top.cy + 6}
                  x2={m.bell.bottom.cx + o * m.bell.bottom.rx}
                  y2={m.bell.bottom.cy + 4}
                  stroke={INK}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
              ))}
              <ellipse cx={m.bell.top.cx} cy={m.bell.top.cy} rx="5" ry="3" fill={INK} />
            </g>
          ))}
        </g>
      );
    case "stack":
      return (
        <g>
          {STANDOFFS.slice(0, 2).map((s, i) => (
            <path key={i} d={s.side} fill="#8A857D" stroke={INK} strokeWidth="0.8" />
          ))}
          <path d={ESC.right} fill="#4F5F4E" stroke={INK} strokeWidth="1.2" />
          <path d={ESC.front} fill="#45553F" stroke={INK} strokeWidth="1.2" />
          <path d={ESC.top} fill="#6B7F6A" stroke={INK} strokeWidth="1.2" />
          {[
            [-18, -18],
            [18, -18],
            [18, 18],
            [-18, 18],
          ].map(([x, z], i) => (
            <path key={i} d={box(x, z, 7, 7, 18, 21).top} fill={INK} />
          ))}
          <path d={CAP.side} fill="#2B2A27" stroke={INK} strokeWidth="0.8" />
          <ellipse {...CAP.top} fill="#57534E" stroke={INK} strokeWidth="0.8" />
          {STANDOFFS.slice(2).map((s, i) => (
            <path key={i} d={s.side} fill="#8A857D" stroke={INK} strokeWidth="0.8" />
          ))}
          <path d={FC.right} fill="#5C6E5B" stroke={INK} strokeWidth="1.2" />
          <path d={FC.front} fill="#4F5F4E" stroke={INK} strokeWidth="1.2" />
          <path d={FC.top} fill="#7E927C" stroke={INK} strokeWidth="1.2" />
          <path d={box(0, 0, 9, 9, 34, 37).top} fill={INK} />
          <path d={box(-16, 14, 5, 4, 34, 36).top} fill={INK} />
          <path d={box(16, -14, 5, 4, 34, 36).top} fill={INK} />
          <ellipse {...isoCircle(20, 20, 35, 2.5)} fill="#C83E2B" />
        </g>
      );
    case "camera":
      return (
        <g>
          <path d={VTX.right} fill="#3A3936" stroke={INK} strokeWidth="1" />
          <path d={VTX.front} fill="#2B2A27" stroke={INK} strokeWidth="1" />
          <path d={VTX.top} fill="#6B7F6A" stroke={INK} strokeWidth="1" />
          <line
            x1={ANTENNA.from[0]}
            y1={ANTENNA.from[1]}
            x2={ANTENNA.to[0]}
            y2={ANTENNA.to[1]}
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx={ANTENNA.to[0]} cy={ANTENNA.to[1]} r="7" fill="#C83E2B" stroke={INK} strokeWidth="1.4" />
          <path d={CAM.right} fill="#2B2A27" stroke={INK} strokeWidth="1.2" />
          <path d={CAM.front} fill="#1E1D1B" stroke={INK} strokeWidth="1.2" />
          <path d={CAM.top} fill="#3A3936" stroke={INK} strokeWidth="1.2" />
          <ellipse cx={CAM_LENS[0]} cy={CAM_LENS[1]} rx="11" ry="10" fill={INK} stroke="#57534E" strokeWidth="2" />
          <ellipse cx={CAM_LENS[0] - 3} cy={CAM_LENS[1] - 3} rx="3.5" ry="3" fill="#F4EFE6" opacity="0.75" />
        </g>
      );
    case "top":
      return (
        <g>
          {CAM_SIDES.map((d, i) => (
            <path key={i} d={d} fill={CARBON} stroke={INK} strokeWidth="1.2" opacity="0.92" />
          ))}
          <path d={TOP_PLATE.right} fill={INK} />
          <path d={TOP_PLATE.front} fill={INK} />
          <path d={TOP_PLATE.top} fill={CARBON_TOP} stroke={INK} strokeWidth="1.4" />
          <path d={TOP_PLATE.top} fill="url(#carbon-weave)" />
          {TOP_HOLES.map((h, i) => (
            <ellipse key={i} {...h} fill="#F4EFE6" opacity="0.35" />
          ))}
        </g>
      );
    case "props":
    default:
      return (
        <g>
          {PROPS.map((p, i) => (
            <g key={i}>
              <ellipse {...p.disc} fill="#F4EFE6" fillOpacity="0.18" stroke={INK} strokeOpacity="0.18" strokeDasharray="4 6" />
              {p.blades.map((d, j) => (
                <path key={j} d={d} fill={i % 2 ? "#D96B27" : "#C83E2B"} fillOpacity="0.88" stroke={INK} strokeWidth="1.2" />
              ))}
              <ellipse {...p.hub} fill={INK} />
            </g>
          ))}
        </g>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function ExplodedDrone() {
  const { motionEnabled } = useMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const legendRef = useRef<HTMLOListElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [exploded, setExploded] = useState(true);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return;
    gsap.registerPlugin(ScrollTrigger);

    const setActive = (progress: number) => {
      const items = legendRef.current?.children;
      if (!items) return;
      // Legend runs top-down (props first), the same order the layers separate in.
      const n = DRONE_LAYERS.length;
      for (let i = 0; i < n; i++) {
        const on = progress > 0.08 + (i / n) * 0.7;
        (items[i] as HTMLElement).dataset.active = on ? "true" : "false";
      }
    };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: !motionEnabled,
        defaults: { ease: "power2.inOut", duration: 1 },
        onUpdate: () => setActive(tl.progress()),
        scrollTrigger: motionEnabled
          ? {
              trigger: stage,
              start: "top top",
              end: "+=180%",
              pin: true,
              scrub: 1,
              anticipatePin: 1,
            }
          : undefined,
      });
      const n = DRONE_LAYERS.length;
      DRONE_LAYERS.forEach((layer, i) => {
        const order = n - 1 - i;
        const at = order * 0.14;
        tl.to(svg.querySelector(`[data-layer="${layer.id}"]`), { x: layer.dx, y: layer.dy, rotation: layer.rot, svgOrigin: "400 380" }, at);
        tl.fromTo(
          svg.querySelector(`[data-callout="${layer.id}"]`),
          { opacity: 0 },
          { opacity: 1, duration: 0.35, ease: "power1.out" },
          at + 0.55,
        );
      });
      tl.to({}, { duration: 0.3 }); // hold fully exploded briefly
      tlRef.current = tl;
      if (!motionEnabled) tl.progress(1);
      setActive(tl.progress());
    }, stage);

    return () => {
      tlRef.current = null;
      ctx.revert();
    };
  }, [motionEnabled]);

  const toggle = () => {
    const next = !exploded;
    setExploded(next);
    tlRef.current?.progress(next ? 1 : 0);
  };

  return (
    <div ref={stageRef} className="relative flex min-h-svh items-center pb-6 pt-20 lg:py-10" data-build-part="fade">
      <div className="mx-auto grid w-full max-w-[1600px] items-center gap-3 px-4 sm:gap-6 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-12">
        <div className="order-2 lg:order-1 lg:col-span-4">
          <p className="hand text-xl text-vermilion sm:text-2xl">
            {motionEnabled ? "scroll to take it apart →" : "the full build, layer by layer"}
          </p>
          <h3 className="display mt-1 text-3xl text-ink sm:mt-2 sm:text-5xl">Kite FPV · 5&quot; quad</h3>
          <p className="mt-3 hidden max-w-md text-[15px] leading-relaxed text-ink-muted sm:block">
            Designed, soldered and tuned by hand. Every layer has a job — the same way I think about a stack, from
            power at the bottom to pixels on top.
          </p>
          <ol ref={legendRef} className="mt-3 grid sm:mt-6 grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-1" aria-label="Drone components, top to bottom">
            {[...DRONE_LAYERS].reverse().map((l, i) => (
              <li
                key={l.id}
                data-active="false"
                className="group flex items-baseline gap-2 border-b border-hairline py-1.5 text-ink-muted transition-colors data-[active=true]:text-ink"
              >
                <span className="w-5 shrink-0 text-[11px] font-bold text-vermilion/70 group-data-[active=true]:text-vermilion">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="block text-[13px] font-bold sm:text-sm">{l.label}</span>
                  <span className="hidden text-xs sm:block">{l.detail}</span>
                </span>
              </li>
            ))}
          </ol>
          {!motionEnabled && (
            <button
              type="button"
              onClick={toggle}
              aria-pressed={exploded}
              className="mt-6 inline-flex h-11 items-center rounded-full border border-ink/25 px-5 text-sm font-bold hover:border-ink"
            >
              {exploded ? "Show assembled" : "Show exploded"}
            </button>
          )}
        </div>

        <div className="order-1 lg:order-2 lg:col-span-8">
          <svg
            ref={svgRef}
            viewBox="-60 -150 920 820"
            className="mx-auto block h-[min(44svh,640px)] w-full sm:h-[min(56svh,640px)] max-w-[900px] lg:h-[min(86svh,820px)]"
            role="img"
            aria-label="Exploded view of a custom FPV drone: propellers, top plate and camera mount, FPV camera and video transmitter, flight controller stack, brushless motors, carbon chassis and LiPo battery."
          >
            <defs>
              <pattern id="carbon-weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                <rect width="4" height="4" fill="#F4EFE6" opacity="0.05" />
                <rect x="4" y="4" width="4" height="4" fill="#F4EFE6" opacity="0.05" />
              </pattern>
            </defs>
            <ellipse cx="400" cy="560" rx="230" ry="26" fill="#141413" opacity="0.07" />
            {DRONE_LAYERS.map((l) => (
              <g key={l.id} data-layer={l.id}>
                <LayerArt id={l.id} />
                <g data-callout={l.id} opacity="0" className="hidden sm:inline">
                  <circle cx={l.anchor[0]} cy={l.anchor[1]} r="3.5" fill="#C83E2B" />
                  <line
                    x1={l.anchor[0]}
                    y1={l.anchor[1]}
                    x2={l.side === "left" ? 150 : 650}
                    y2={l.anchor[1]}
                    stroke="#141413"
                    strokeOpacity="0.5"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={l.side === "left" ? 146 : 654}
                    y={l.anchor[1] - 6}
                    textAnchor={l.side === "left" ? "end" : "start"}
                    fontSize="15"
                    fontWeight="800"
                    fill="#141413"
                    style={{ fontFamily: "var(--font-manrope)" }}
                  >
                    {l.label}
                  </text>
                </g>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
