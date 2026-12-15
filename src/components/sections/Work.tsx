"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { projects, type Project, type ProjectCategory } from "@/data/portfolio";
import { InkCover } from "@/components/InkCover";
import { SectionHeader } from "@/components/SectionHeader";
import { useMotion } from "@/components/providers/MotionProvider";

const FILTERS: Array<"All" | ProjectCategory> = ["All", "Full-Stack", "App", "Creative", "Hardware"];

type Selection = { project: Project; origin: "featured" | "archive" };

function ProjectLinks({ project, size = "sm" }: { project: Project; size?: "sm" | "md" }) {
  const cls =
    size === "md"
      ? "inline-flex h-11 items-center gap-2 rounded-full border border-ink/25 px-5 text-sm font-bold hover:border-ink"
      : "inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-ink brush-link";
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {project.live && (
        <a href={project.live} target="_blank" rel="noreferrer" className={cls}>
          Live site <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      )}
      {project.github && (
        <a href={project.github} target="_blank" rel="noreferrer" className={cls}>
          GitHub <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
      {tags.map((t) => (
        <li key={t} className="rounded-full border border-hairline px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
          {t}
        </li>
      ))}
    </ul>
  );
}

export function Work() {
  const { lenisRef } = useMotion();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selection | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const archive = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter !== "All" && p.category !== filter) return false;
      if (!q) return true;
      return [p.title, p.summary, p.role, p.year, ...p.tags].join(" ").toLowerCase().includes(q);
    });
  }, [filter, query]);

  const open = (project: Project, origin: Selection["origin"]) => (e: React.MouseEvent<HTMLElement>) => {
    returnFocusRef.current = e.currentTarget;
    setSelected({ project, origin });
  };

  // Modal: lock scroll, Escape to close, focus management.
  useEffect(() => {
    if (!selected) return;
    const lenis = lenisRef.current;
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
      returnFocusRef.current?.focus();
    };
  }, [selected, lenisRef]);

  return (
    <section id="work" aria-labelledby="work-title" data-build-section="work" className="relative scroll-mt-[72px] py-24 sm:py-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="01"
          eyebrow="Selected Work"
          id="work-title"
          title={
            <>
              Selected <span className="text-vermilion">Work</span>
            </>
          }
          aside="Full-stack platforms and production apps first — with a little hardware and creative code on the side."
        />

        {/* Featured */}
        <ol className="mt-16 space-y-20 sm:space-y-28">
          {featured.map((p, i) => (
            <li key={p.slug} data-build-part="" className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <button
                type="button"
                onClick={open(p, "featured")}
                className={`group block w-full text-left lg:col-span-7 ${i % 2 ? "lg:order-2" : ""}`}
                aria-label={`Open details for ${p.title}`}
              >
                <motion.div
                  layoutId={`featured-${p.slug}`}
                  className="ink-card overflow-hidden rounded-[22px] bg-washi-deep transition-transform duration-500 group-hover:-translate-y-1.5"
                >
                  <InkCover
                    project={p}
                    className="aspect-[16/10] h-auto w-full transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </motion.div>
              </button>
              <div className={`lg:col-span-5 ${i % 2 ? "lg:order-1" : ""}`}>
                <p className="display text-7xl text-ink/10 sm:text-8xl" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="display -mt-6 text-5xl text-ink sm:-mt-8 sm:text-6xl">{p.title}</h3>
                <p className="mt-4 text-lg leading-relaxed text-ink-muted">{p.summary}</p>
                <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-ink">
                  {p.role} <span className="text-ink-muted">· {p.year}</span>
                </p>
                <div className="mt-5">
                  <Tags tags={p.tags} />
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <button
                    type="button"
                    onClick={open(p, "featured")}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-vermilion brush-link"
                  >
                    Case notes <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                  <ProjectLinks project={p} />
                </div>
              </div>
            </li>
          ))}
        </ol>

        {/* Archive */}
        <div data-build-part="" className="mt-28 border-t border-hairline pt-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h3 className="display text-4xl text-ink sm:text-5xl">The Archive</h3>
              <p className="hand mt-1 text-2xl text-ink-muted">everything else, sorted by ink color</p>
            </div>
            <div className="flex flex-col gap-4 lg:items-end">
              <LayoutGroup id="archive-tabs">
                <div role="tablist" aria-label="Filter projects" className="-mx-1 flex flex-wrap gap-1">
                  {FILTERS.map((f) => (
                    <button
                      key={f}
                      role="tab"
                      type="button"
                      aria-selected={filter === f}
                      onClick={() => setFilter(f)}
                      className="relative min-h-11 rounded-full px-4 text-sm font-bold text-ink-muted transition-colors aria-selected:text-washi"
                    >
                      {filter === f && (
                        <motion.span
                          layoutId="archive-pill"
                          className="absolute inset-0 rounded-full bg-ink"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span className="relative">{f}</span>
                    </button>
                  ))}
                </div>
              </LayoutGroup>
              <label className="relative block w-full lg:w-80">
                <span className="sr-only">Search projects</span>
                <Search
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or tech…"
                  className="h-12 w-full rounded-full border border-hairline bg-washi/70 pl-11 pr-4 text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none"
                />
              </label>
            </div>
          </div>

          <motion.ul layout className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              {archive.map((p) => (
                <motion.li
                  key={p.slug}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 320, damping: 30 }}
                >
                  <button
                    type="button"
                    onClick={open(p, "archive")}
                    className="ink-card group flex h-full w-full flex-col rounded-[20px] bg-washi/60 p-3 text-left backdrop-blur-[2px] hover:-translate-y-1"
                  >
                    <motion.div layoutId={`archive-${p.slug}`} className="overflow-hidden rounded-[14px]">
                      <InkCover project={p} className="aspect-[16/10] h-auto w-full" />
                    </motion.div>
                    <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="display text-2xl text-ink">{p.title}</span>
                        <span className="text-xs font-bold text-ink-muted">{p.year}</span>
                      </div>
                      <span className="mt-2 text-sm leading-relaxed text-ink-muted">{p.summary}</span>
                      <span className="mt-4 flex flex-wrap gap-1.5">
                        {p.tags.slice(0, 3).map((t) => (
                          <span key={t} className="rounded-full border border-hairline px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                            {t}
                          </span>
                        ))}
                      </span>
                    </div>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          {archive.length === 0 && (
            <p className="hand mt-10 text-center text-2xl text-ink-muted">Nothing here yet — try another brush.</p>
          )}
        </div>
      </div>

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close project details"
              className="absolute inset-0 cursor-default bg-ink/55 backdrop-blur-sm"
              onClick={() => setSelected(null)}
              tabIndex={-1}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-dialog-title"
              data-lenis-prevent
              className="relative max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-washi p-4 shadow-2xl sm:rounded-[28px] sm:p-6"
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            >
              <motion.div
                layoutId={`${selected.origin}-${selected.project.slug}`}
                className="overflow-hidden rounded-[18px]"
              >
                <InkCover project={selected.project} className="aspect-[16/9] h-auto w-full" />
              </motion.div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setSelected(null)}
                className="absolute right-6 top-6 grid h-11 w-11 place-items-center rounded-full bg-washi text-ink shadow-md hover:bg-ink hover:text-washi sm:right-9 sm:top-9"
                aria-label="Close"
              >
                <X size={18} aria-hidden="true" />
              </button>
              <div className="px-2 pb-2 pt-6">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-vermilion">
                  {selected.project.category} · {selected.project.year}
                </p>
                <h3 id="project-dialog-title" className="display mt-2 text-5xl text-ink sm:text-6xl">
                  {selected.project.title}
                </h3>
                <p className="mt-2 text-sm font-bold text-ink">{selected.project.role}</p>
                <p className="mt-4 text-base leading-relaxed text-ink-muted">{selected.project.description}</p>
                <div className="mt-6">
                  <Tags tags={selected.project.tags} />
                </div>
                <div className="mt-8">
                  <ProjectLinks project={selected.project} size="md" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
