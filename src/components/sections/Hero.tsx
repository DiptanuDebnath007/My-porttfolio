"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight, Download, Layers, Smartphone } from "lucide-react";
import { profile } from "@/data/portfolio";
import { InkHeading } from "@/components/InkHeading";
import { AnimeRealReveal } from "@/components/AnimeRealReveal";
import { Magnetic } from "@/components/Magnetic";
import { useMotion } from "@/components/providers/MotionProvider";

export function Hero() {
  const { motionEnabled, scrollTo } = useMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!motionEnabled || !sectionRef.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.to(portraitRef.current, {
        yPercent: -10,
        ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(textRef.current, {
        yPercent: 8,
        opacity: 0.35,
        ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: true },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [motionEnabled]);

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-label="Introduction"
      className="relative flex min-h-svh items-center pb-16 pt-[96px] lg:pb-10"
    >
      <div className="mx-auto grid w-full max-w-[1600px] items-center gap-12 px-4 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12">
        <div ref={textRef} className="relative lg:col-span-7 lg:pl-[4vw] xl:pl-[6vw]">
          <div data-build-step="2">
          <p className="inline-flex min-h-9 items-center gap-2.5 rounded-full border border-hairline bg-washi/70 px-3.5 text-xs font-bold uppercase tracking-[0.16em] text-ink backdrop-blur-sm">
            <span className="pulse-dot h-2 w-2 rounded-full bg-moss" aria-hidden="true" />
            {profile.availability}
          </p>

          <p className="hand mt-8 text-3xl text-vermilion" aria-hidden="true">
            hello, I&apos;m —
          </p>

          <InkHeading as="h1" className="display mt-1 text-[clamp(4.25rem,21vw,7.5rem)] text-ink lg:text-[clamp(6rem,12vw,13rem)]">
            <span className="block">{profile.firstName}</span>
            <span className="block">{profile.lastName}</span>
          </InkHeading>

          <p className="mt-6 max-w-xl text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            {profile.role}
          </p>
          <ul className="mt-4 grid max-w-xl gap-x-6 gap-y-3 sm:grid-cols-2" aria-label="Primary highlights">
            {profile.highlights.map((h, i) => (
              <li key={h.title} className="border-l-2 border-vermilion/70 pl-3">
                <span className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                  {i === 0 ? <Layers size={14} aria-hidden="true" /> : <Smartphone size={14} aria-hidden="true" />}
                  {h.title}
                </span>
                <span className="mt-0.5 block text-sm leading-snug text-ink-muted">{h.body}</span>
              </li>
            ))}
          </ul>
          </div>

          <div data-build-step="4">
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnetic>
              <a
                href="#work"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo("work");
                }}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-washi transition-colors hover:bg-vermilion"
              >
                See selected work <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </Magnetic>
            <a
              href={profile.cvUrl}
              download
              className="inline-flex h-12 items-center gap-2 rounded-full border border-ink/25 px-6 text-sm font-bold text-ink transition-colors hover:border-ink"
            >
              <Download size={16} aria-hidden="true" /> Download CV
            </a>
          </div>

          <dl className="mt-10 grid max-w-xl grid-cols-3 border-t border-hairline">
            {profile.metrics.map((m) => (
              <div key={m.label} className="border-r border-hairline py-4 pr-3 last:border-r-0 [&:not(:first-child)]:pl-4">
                <dt className="sr-only">{m.label}</dt>
                <dd className="display text-4xl text-ink sm:text-5xl">{m.value}</dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-ink-muted">{m.label}</dd>
              </div>
            ))}
          </dl>
          </div>
        </div>

        <div className="relative lg:col-span-5" data-build-step="3">
          <div ref={portraitRef} className="relative mx-auto w-full max-w-[440px] will-change-transform">
            {/* Vertical sumi-e caption and hanko seal. */}
            <p
              className="absolute -left-10 top-6 hidden text-sm font-bold tracking-[0.5em] text-ink-muted [writing-mode:vertical-rl] xl:block"
              aria-hidden="true"
            >
              墨絵 · 紅葉
            </p>
            <div
              className="absolute -right-3 top-8 z-10 grid h-16 w-16 rotate-6 place-items-center rounded-full bg-washi shadow-[0_10px_24px_-12px_rgba(20,20,19,0.55)] ring-1 ring-ink/10"
              aria-hidden="true"
            >
              <Image src="/images/logo.png" alt="" width={52} height={52} className="h-[52px] w-[52px]" />
            </div>
            <AnimeRealReveal
              alt={`${profile.firstName} ${profile.lastName}`}
              radius={100}
              feather={45}
              fadeOutDuration={400}
              // Measured so the illustration's glasses, eyes and jaw sit on the photo's.
              offsetX={0.008}
              offsetY={0.026}
              scale={0.98}
            />
          </div>
        </div>
      </div>

      {/* Right edge: the bottom-left corner belongs to the tiny house. */}
      <div className="pointer-events-none absolute bottom-28 right-3 hidden xl:block">
        <Magnetic className="pointer-events-auto">
          <a
            href="#work"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("work");
            }}
            className="flex flex-col items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-ink-muted hover:text-ink"
            aria-label="Scroll to selected work"
          >
            <span>Scroll</span>
            <span className="relative block h-12 w-px overflow-hidden bg-ink/15">
              <span className="scroll-cue-line absolute inset-0 bg-ink" />
            </span>
            <ArrowDown size={14} aria-hidden="true" />
          </a>
        </Magnetic>
      </div>
    </section>
  );
}
