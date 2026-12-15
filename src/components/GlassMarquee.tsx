/**
 * A slowly scrolling band of liquid-glass tags. CSS-only (see .marquee in globals.css):
 * pauses on hover/focus, and stands still when Motion is off.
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
  const tags = (hidden: boolean) =>
    items.map((item, i) => (
      <li key={`${hidden ? "b" : "a"}-${i}`} className="glass-tag" aria-hidden={hidden || undefined}>
        <span className="glass-tag-dot" aria-hidden="true" />
        {item}
      </li>
    ));

  return (
    <div className="relative py-4 sm:py-8" aria-label={label} role="region">
      <div className="relative -mx-[4vw]" style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}>
        <div
          className="marquee"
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
  );
}
