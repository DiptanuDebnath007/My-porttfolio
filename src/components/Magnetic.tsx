"use client";

import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useMotion } from "@/components/providers/MotionProvider";

/**
 * Wraps a child in a magnetic spring (stiffness 220, damping 20).
 * Uses motion values only, so pointer movement never re-renders React.
 */
export function Magnetic({
  children,
  strength = 0.35,
  className = "",
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const { motionEnabled } = useMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 20 });
  const sy = useSpring(y, { stiffness: 220, damping: 20 });

  // Centre measured once per hover (before the element starts moving), never per move.
  const centre = useRef<{ x: number; y: number } | null>(null);
  const onEnter = (e: React.PointerEvent) => {
    if (!motionEnabled || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    centre.current = { x: r.left + r.width / 2 - sx.get(), y: r.top + r.height / 2 - sy.get() };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!motionEnabled || e.pointerType !== "mouse") return;
    if (!centre.current) onEnter(e);
    const c = centre.current;
    if (!c) return;
    x.set((e.clientX - c.x) * strength);
    y.set((e.clientY - c.y) * strength);
  };
  const reset = () => {
    centre.current = null;
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className={`inline-flex ${className}`}
      style={motionEnabled ? { x: sx, y: sy } : undefined}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}
