"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowUpRight, Menu, Pause, Wind, X } from "lucide-react";
import { navItems, profile } from "@/data/portfolio";
import { useMotion } from "@/components/providers/MotionProvider";
import { Magnetic } from "@/components/Magnetic";

type SectionId = (typeof navItems)[number]["id"];

export function Header() {
  const { motionEnabled, setMotionEnabled, scrollTo } = useMotion();
  const [active, setActive] = useState<SectionId | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // Active section tracking.
  useEffect(() => {
    const els = navItems
      .map((n) => document.getElementById(n.id))
      .filter((el): el is HTMLElement => Boolean(el));
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id as SectionId);
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    els.forEach((el) => io.observe(el));

    const hero = document.getElementById("top");
    const heroIo = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.5) setActive(null);
      },
      { threshold: [0, 0.5, 0.9] },
    );
    if (hero) heroIo.observe(hero);

    // Solid header once the page leaves the very top (React skips identical state).
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      heroIo.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    scrollTo(id);
    history.replaceState(null, "", `#${id}`);
  };

  const MotionToggle = (
    <button
      type="button"
      onClick={() => setMotionEnabled(!motionEnabled)}
      aria-pressed={motionEnabled}
      className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-4 text-xs font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink/50"
    >
      {motionEnabled ? <Wind size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
      <span>Motion {motionEnabled ? "On" : "Off"}</span>
    </button>
  );

  return (
    <header
      id="site-header"
      data-build-step="1"
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled || open
          ? "border-b border-hairline bg-washi/80 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <a
          href="#top"
          onClick={go("top")}
          className="group flex min-h-11 items-center gap-2.5"
          aria-label={`${profile.firstName} ${profile.lastName}, back to top`}
        >
          {/* Paper disc keeps the ink logo legible over the maple branch behind the header. */}
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-washi shadow-[0_2px_10px_-2px_rgba(20,20,19,0.25)] ring-1 ring-ink/10">
            <Image
              src="/images/logo.png"
              alt=""
              width={36}
              height={36}
              preload
              className="h-9 w-9 transition-transform duration-500 group-hover:rotate-[-12deg]"
            />
          </span>
          <span className="display text-[26px] leading-none tracking-[0.04em]">{profile.wordmark}</span>
        </a>

        <nav aria-label="Primary" className="hidden lg:block">
          <LayoutGroup id="nav">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={go(item.id)}
                    aria-current={active === item.id ? "true" : undefined}
                    className="relative flex min-h-11 items-center px-3 text-sm xl:px-4 font-semibold text-ink-muted transition-colors hover:text-ink aria-[current]:text-ink"
                  >
                    {item.label}
                    {active === item.id && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute inset-x-3 bottom-2 xl:inset-x-4 h-[2px] rounded-full bg-vermilion"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </LayoutGroup>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">{MotionToggle}</div>
          {/* Visibility lives on the wrapper: Magnetic always applies inline-flex. */}
          <div className="hidden lg:block">
            <Magnetic>
              <a
                href="#contact"
                onClick={go("contact")}
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 text-sm font-bold text-washi transition-colors hover:bg-vermilion"
              >
                Let&apos;s talk <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </Magnetic>
          </div>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-hairline lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="border-t border-hairline bg-washi/95 px-4 pb-6 pt-2 backdrop-blur-md lg:hidden"
          >
            <ul>
              {navItems.map((item, i) => (
                <li key={item.id} className="border-b border-hairline">
                  <a
                    href={`#${item.id}`}
                    onClick={go(item.id)}
                    className="flex min-h-14 items-center justify-between py-3"
                  >
                    <span className="display text-4xl">{item.label}</span>
                    <span className="text-xs font-bold text-ink-muted">0{i + 1}</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {MotionToggle}
              <a
                href="#contact"
                onClick={go("contact")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-washi"
              >
                Let&apos;s talk <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
