"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useMotion } from "@/components/providers/MotionProvider";
import { HOUSE_OPEN_EVENT, useBuildersHome } from "@/lib/intro";

/**
 * Docked bottom-left: the house the builder cursors sleep in.
 * Click → soft-belly squash-and-stretch spring + soap bubbles carrying "Zzz".
 */

const SPRING = { type: "spring" as const, stiffness: 320, damping: 11, mass: 0.9 };
const MAX_BUBBLES = 30;
const GLYPHS = ["Z", "z", "Zzz", "z", "Zz"];

type Bubble = {
  id: number;
  size: number;
  glyph: string;
  life: number;
  tilt: number;
  wobble: number;
  float: { x: number[]; y: number[]; opacity: number[]; scale: number[] };
};

function makeBubble(id: number, index: number): Bubble {
  const r = Math.random;
  const size = 18 + r() * 24;
  const rise = 130 + r() * 150 + index * 18;
  const drift = 24 + r() * 70;
  const sway = 10 + r() * 16;
  return {
    id,
    size,
    glyph: GLYPHS[Math.floor(r() * GLYPHS.length)],
    life: 2.5 + r() * 2,
    tilt: 8 + r() * 10,
    wobble: 1.1 + r() * 0.8,
    float: {
      x: [0, sway * 0.6, -sway * 0.4 + drift * 0.35, sway * 0.5 + drift * 0.7, drift],
      y: [0, -rise * 0.22, -rise * 0.5, -rise * 0.78, -rise],
      opacity: [0, 1, 1, 1, 1],
      scale: [0.35, 1, 1, 1.02, 1.05],
    },
  };
}

/** Walls bulge outward with the squash (b > 0) and pinch in on the rebound (b < 0). */
const wallsPath = (b: number) =>
  `M14 31 Q${(14 - b * 4.5).toFixed(2)} 43.5 14 56 L50 56 Q${(50 + b * 4.5).toFixed(2)} 43.5 50 31 Z`;
const roofPath = (b: number) =>
  `M8 33 Q${(19 - b * 1.6).toFixed(2)} ${(21 - b * 2.4).toFixed(2)} 32 10 Q${(45 + b * 1.6).toFixed(2)} ${(21 - b * 2.4).toFixed(2)} 56 33 Z`;

function SoapBubble({ bubble, onDone }: { bubble: Bubble; onDone: (id: number) => void }) {
  const [popped, setPopped] = useState(false);
  const droplets = 7;

  return (
    <motion.div
      className="pointer-events-none absolute left-0 top-0"
      style={{ width: bubble.size, height: bubble.size, marginLeft: -bubble.size / 2, marginTop: -bubble.size / 2 }}
      initial={{ x: 0, y: 0, opacity: 0, scale: 0.35 }}
      animate={bubble.float}
      transition={{ duration: bubble.life, ease: "easeOut", times: [0, 0.2, 0.5, 0.78, 1] }}
      onAnimationComplete={() => setPopped(true)}
    >
      {!popped ? (
        <motion.div
          className="soap-bubble grid h-full w-full place-items-center"
          animate={{ scaleX: [1, 1.07, 0.95, 1.04, 1], scaleY: [1, 0.94, 1.06, 0.97, 1] }}
          transition={{ duration: bubble.wobble, repeat: Infinity, ease: "easeInOut" }}
        >
          <motion.span
            className="hand relative z-[1] select-none font-medium leading-none text-ink-muted"
            style={{ fontSize: Math.max(11, bubble.size * (bubble.glyph.length > 1 ? 0.34 : 0.5)) }}
            animate={{ rotate: [-bubble.tilt, bubble.tilt] }}
            transition={{ duration: 1.6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
          >
            {bubble.glyph}
          </motion.span>
        </motion.div>
      ) : (
        <div className="relative h-full w-full">
          {Array.from({ length: droplets }, (_, i) => {
            const a = (i / droplets) * Math.PI * 2;
            const d = bubble.size * 0.62;
            return (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 h-[4px] w-[4px] rounded-full"
                style={{
                  marginLeft: -2,
                  marginTop: -2,
                  background: i % 2 ? "rgba(120,175,255,0.85)" : "rgba(255,150,180,0.85)",
                  boxShadow: "0 0 0 0.5px rgba(20,20,19,0.2)",
                }}
                initial={{ x: Math.cos(a) * d * 0.45, y: Math.sin(a) * d * 0.45, scale: 1.35, opacity: 1 }}
                animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, scale: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onAnimationComplete={i === 0 ? () => onDone(bubble.id) : undefined}
              />
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

function HouseArt({ bulge, home }: { bulge: MotionValue<number>; home: boolean }) {
  const walls = useTransform(bulge, wallsPath);
  const roof = useTransform(bulge, roofPath);
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="th-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F6C26B" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#F6C26B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="58.5" rx="23" ry="2.6" fill="#141413" opacity="0.12" />
      {/* Chimney */}
      <rect x="41" y="12" width="7" height="13" rx="1" fill="#D96B27" stroke="#141413" strokeWidth="2" />
      <rect x="39.5" y="10.5" width="10" height="3.2" rx="1" fill="#141413" />
      {/* Walls */}
      <motion.path d={walls} fill="#F4EFE6" stroke="#141413" strokeWidth="2" strokeLinejoin="round" />
      {/* Window glow halo */}
      <circle
        cx="40"
        cy="41.5"
        r="13"
        fill="url(#th-glow)"
        className={home ? "tiny-house-glow" : ""}
        style={{ opacity: home ? 1 : 0, transition: "opacity 0.9s ease" }}
      />
      {/* Window */}
      <rect
        x="35"
        y="37"
        width="10"
        height="9"
        rx="1.6"
        fill={home ? "#F6C26B" : "#3A3936"}
        stroke="#141413"
        strokeWidth="1.6"
        style={{ transition: "fill 0.9s ease" }}
      />
      <path d="M40 37v9M35 41.5h10" stroke="#141413" strokeWidth="1.1" />
      {/* Door: open while the builders are out, closed once they are home. */}
      <path
        data-tiny-house-door=""
        d="M19 56V45.5a4.5 4.5 0 0 1 9 0V56Z"
        fill={home ? "#141413" : "#2B2622"}
        stroke="#141413"
        strokeWidth="1.8"
      />
      <path
        d="M19 56V45.5l-4.5-2V56Z"
        fill="#C83E2B"
        stroke="#141413"
        strokeWidth="1.4"
        strokeLinejoin="round"
        style={{ opacity: home ? 0 : 1, transition: "opacity 0.4s ease" }}
      />
      <circle cx="21.4" cy="50.5" r="0.9" fill="#F4EFE6" style={{ opacity: home ? 1 : 0 }} />
      {/* Roof */}
      <motion.path d={roof} fill="#C83E2B" stroke="#141413" strokeWidth="2" strokeLinejoin="round" />
      <path d="M17 26.5 L32 14" stroke="#F4EFE6" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

const SLIDE_SPRING = { type: "spring" as const, stiffness: 260, damping: 24 };
const TUCK_AFTER_MS = 5000;

export function SleepyTinyHouse() {
  const { motionEnabled } = useMotion();
  const home = useBuildersHome();
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const nextId = useRef(0);
  const squishToken = useRef(0);
  const tuckTimer = useRef(0);

  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const opacity = useMotionValue(1);
  // 0 = peeking out of the left wall, 1 = fully out.
  const slide = useMotionValue(0);
  const x = useTransform(slide, (v) => `calc(${(-48 + v * 48).toFixed(2)}% + ${(v * 12).toFixed(2)}px)`);
  // Walls and roof bulge with the horizontal squash.
  const bulge = useTransform(sx, (v) => Math.max(-0.8, Math.min(1.6, (v - 1) / 0.24)));

  const scheduleTuck = useCallback(() => {
    window.clearTimeout(tuckTimer.current);
    tuckTimer.current = window.setTimeout(() => animate(slide, 0, SLIDE_SPRING), TUCK_AFTER_MS);
  }, [slide]);

  const slideOut = useCallback(() => {
    animate(slide, 1, SLIDE_SPRING);
    scheduleTuck();
  }, [slide, scheduleTuck]);

  // The builders ask the house to open its door when they come home.
  useEffect(() => {
    window.addEventListener(HOUSE_OPEN_EVENT, slideOut);
    return () => {
      window.removeEventListener(HOUSE_OPEN_EVENT, slideOut);
      window.clearTimeout(tuckTimer.current);
    };
  }, [slideOut]);

  const removeBubble = useCallback((id: number) => {
    setBubbles((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const onClick = () => {
    slideOut();
    if (!motionEnabled) {
      animate(opacity, [1, 0.55, 1], { duration: 0.7, ease: "easeInOut" });
      return;
    }
    // Quick soft-belly squash, then an elastic spring home. Rapid clicks build
    // on whatever squash is already there instead of resetting it.
    const token = ++squishToken.current;
    const peakX = 1 + Math.min(0.42, 0.24 + Math.max(0, sx.get() - 1) * 0.6);
    const peakY = 1 - (peakX - 1) * 0.92;
    animate(sx, peakX, { duration: 0.09, ease: "easeOut" });
    animate(sy, peakY, { duration: 0.09, ease: "easeOut" }).then(() => {
      if (token !== squishToken.current) return;
      animate(sx, 1, SPRING);
      animate(sy, 1, SPRING);
    });

    const n = 3 + Math.floor(Math.random() * 3);
    const fresh = Array.from({ length: n }, (_, i) => makeBubble(nextId.current++, i));
    setBubbles((prev) => [...prev, ...fresh].slice(-MAX_BUBBLES));
  };

  return (
    <motion.div
      className="tiny-house-dock group fixed z-50 h-[52px] w-[52px] sm:h-[60px] sm:w-[60px]"
      style={{ x }}
    >
      {/* Bubbles rise from the chimney. */}
      <div className="pointer-events-none absolute left-[69%] top-[16%]" aria-hidden="true">
        {bubbles.map((b) => (
          <SoapBubble key={b.id} bubble={b} onDone={removeBubble} />
        ))}
      </div>

      <motion.button
        type="button"
        onClick={onClick}
        onFocus={slideOut}
        onBlur={scheduleTuck}
        aria-label="Wake up the builder cursors"
        // The ::after strip widens the hit area past the wall while peeking (44px+).
        className="relative block h-full w-full cursor-pointer rounded-xl outline-offset-4 after:absolute after:inset-y-0 after:-right-[18px] after:w-[18px] after:content-['']"
        style={{ scaleX: sx, scaleY: sy, opacity, transformOrigin: "50% 100%" }}
      >
        <HouseArt bulge={bulge} home={home} />
      </motion.button>

      <span
        className="hand pointer-events-none absolute bottom-1 left-full ml-3 hidden whitespace-nowrap text-lg text-ink-muted opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:block"
        aria-hidden="true"
      >
        {home ? "shh… the builders are asleep" : "builders at work"}
      </span>
    </motion.div>
  );
}
