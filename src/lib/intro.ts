"use client";

import { useSyncExternalStore } from "react";

/** Keep in sync with INTRO_BOOT_SCRIPT in src/app/layout.tsx. */
export const INTRO_SESSION_KEY = "portfolio-intro-built";

export type IntroPhase = "pending" | "building" | "retiring" | "done";

export function readIntroPhase(): IntroPhase {
  const v = document.documentElement.getAttribute("data-intro");
  return v === "pending" || v === "building" || v === "retiring" ? v : "done";
}

export function setIntroPhase(phase: IntroPhase) {
  const root = document.documentElement;
  if (phase === "done") root.removeAttribute("data-intro");
  else root.setAttribute("data-intro", phase);
}

export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    /* storage blocked: the intro may replay, which is harmless */
  }
}

function subscribe(callback: () => void) {
  const mo = new MutationObserver(callback);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro"] });
  return () => mo.disconnect();
}

/** Current intro phase, driven by the data-intro attribute on <html>. */
export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(subscribe, readIntroPhase, () => "done" as IntroPhase);
}
