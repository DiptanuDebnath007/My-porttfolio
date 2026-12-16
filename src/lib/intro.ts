"use client";

import { useSyncExternalStore } from "react";

/**
 * Build state lives on <html> so CSS can style it before React hydrates:
 *  - data-intro:      hero intro      pending → building → retiring → (removed)
 *  - data-site-build: rest of the site pending → active → retiring → (removed)
 *    (pending/active lock the page; retiring is the flight home, already unlocked)
 * Keep the keys in sync with INTRO_BOOT_SCRIPT in src/app/layout.tsx.
 */
export const INTRO_SESSION_KEY = "portfolio-intro-built";
export const SITE_SESSION_KEY = "portfolio-full-build-done";

/** Window event asking the tiny house to slide out of the wall. */
export const HOUSE_OPEN_EVENT = "tinyhouse:open";

export type IntroPhase = "pending" | "building" | "retiring" | "done";
export type SitePhase = "pending" | "active" | "retiring" | "done";

export function readIntroPhase(): IntroPhase {
  const v = document.documentElement.getAttribute("data-intro");
  return v === "pending" || v === "building" || v === "retiring" ? v : "done";
}

export function setIntroPhase(phase: IntroPhase) {
  const root = document.documentElement;
  if (phase === "done") root.removeAttribute("data-intro");
  else root.setAttribute("data-intro", phase);
}

export function readSitePhase(): SitePhase {
  const v = document.documentElement.getAttribute("data-site-build");
  return v === "pending" || v === "active" || v === "retiring" ? v : "done";
}

export function setSitePhase(phase: SitePhase) {
  const root = document.documentElement;
  if (phase === "done") root.removeAttribute("data-site-build");
  else root.setAttribute("data-site-build", phase);
}

function remember(key: string) {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    /* storage blocked: the build may replay, which is harmless */
  }
}
export const markIntroSeen = () => remember(INTRO_SESSION_KEY);
export const markSiteBuilt = () => remember(SITE_SESSION_KEY);

function subscribe(callback: () => void) {
  const mo = new MutationObserver(callback);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro", "data-site-build"] });
  return () => mo.disconnect();
}

/** Current hero intro phase. */
export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(subscribe, readIntroPhase, () => "done" as IntroPhase);
}

/** True once the builder cursors have finished everything and gone home. */
export function useBuildersHome(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => readIntroPhase() === "done" && readSitePhase() === "done",
    () => true,
  );
}
