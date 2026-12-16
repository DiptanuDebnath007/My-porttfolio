"use client";

import { useEffect, useRef } from "react";

/**
 * A slowly scrolling band of liquid-glass tags. The loop itself is CSS (see .marquee in
 * globals.css): it pauses on hover/focus, stands still when Motion is off, and is paused
 * whenever the band is off screen, because every tag runs a live backdrop blur.
 */
export function GlassMarquee({
  items,
  label,
  reverse = false,
  duration = 42,
  tilt = 0,
}: {
  items: readonly string[];
  label: string;
  reverse?: boolean;
  /** Seconds for one full loop. */
  duration?: number;
  /** Slight editorial tilt of the whole band, in degrees. */
  tilt?: number;
}) {
  const bandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    if (!band) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) band.removeAttribute("data-offscreen");
        else band.setAttribute("data-offscreen", "");
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(band);
    return () => io.disconnect();
  }, []);

  const tags = (hidden: boolean) =>
    items.map((item, i) => (
      <li key={`${hidden ? "b" : "a"}-${i}`} className="glass-tag" aria-hidden={hidden || undefined}>
        <span className="glass-tag-dot" aria-hidden="true" />
        {item}
      </li>
    ));

  return (
    <div className="relative py-4 sm:py-8" aria-label={label} role="region" data-build-section="marquee">
      <div data-build-part="fade">
        <div className="relative -mx-[4vw]" style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}>
          <div
            ref={bandRef}
            className="marquee"
            data-offscreen=""
            data-reverse={reverse ? "" : undefined}
            style={{ ["--duration" as string]: `${duration}s` }}
          >
            <div className="marquee-pools" aria-hidden="true" />
            {/* Two identical halves make a seamless loop; the second is hidden from screen readers. */}
            <ul className="marquee-track relative">
              {tags(false)}
              {tags(true)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
