"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionConfig } from "motion/react";

/* ------------------------------------------------------------------ */
/* Motion preference store (localStorage + prefers-reduced-motion).    */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = "sumi-motion";
type Pref = "on" | "off" | null;

const listeners = new Set<() => void>();
let memoryPref: Pref = null;

function readPref(): Pref {
  if (memoryPref) return memoryPref;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "on" || v === "off" ? v : null;
  } catch {
    return null;
  }
}

function getSnapshot(): boolean {
  const pref = readPref();
  if (pref) return pref === "on";
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerSnapshot(): boolean {
  return true;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  mq.addEventListener("change", callback);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    mq.removeEventListener("change", callback);
    window.removeEventListener("storage", onStorage);
  };
}

function writePref(on: boolean) {
  memoryPref = on ? "on" : "off";
  try {
    window.localStorage.setItem(STORAGE_KEY, memoryPref);
  } catch {
    /* storage unavailable: keep the in-memory preference */
  }
  listeners.forEach((l) => l());
}

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

type MotionContextValue = {
  motionEnabled: boolean;
  setMotionEnabled: (on: boolean) => void;
  lenisRef: RefObject<Lenis | null>;
  scrollTo: (id: string) => void;
};

const MotionContext = createContext<MotionContextValue | null>(null);

export function useMotion() {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error("useMotion must be used inside <MotionProvider>");
  return ctx;
}

const HEADER_OFFSET = 72;

export function MotionProvider({ children }: { children: ReactNode }) {
  const motionEnabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    document.documentElement.dataset.motion = motionEnabled ? "on" : "off";
  }, [motionEnabled]);

  // Lenis smooth scroll, driven by the GSAP ticker so ScrollTrigger stays in sync.
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (!motionEnabled) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      anchors: { offset: -HEADER_OFFSET },
    });
    lenisRef.current = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      gsap.ticker.remove(tick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [motionEnabled]);

  const setMotionEnabled = useCallback((on: boolean) => writePref(on), []);

  const scrollTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -HEADER_OFFSET });
    } else {
      const top = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
      window.scrollTo({ top, behavior: "auto" });
    }
  }, []);

  const value = useMemo(
    () => ({ motionEnabled, setMotionEnabled, lenisRef, scrollTo }),
    [motionEnabled, setMotionEnabled, scrollTo],
  );

  return (
    <MotionContext.Provider value={value}>
      <MotionConfig reducedMotion={motionEnabled ? "never" : "always"}>
        {children}
      </MotionConfig>
    </MotionContext.Provider>
  );
}
