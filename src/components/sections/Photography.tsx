"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { photos, type Photo } from "@/data/photography";
import { SectionHeader } from "@/components/SectionHeader";
import { useMotion } from "@/components/providers/MotionProvider";

function ExifLine({ photo }: { photo: Photo }) {
  const e = photo.exif;
  if (!e) return null;
  const parts = [e.camera, e.lens, e.focal, e.aperture, e.shutter, e.iso && `ISO ${e.iso}`].filter(Boolean);
  if (!parts.length) return null;
  return <p className="text-xs font-semibold tracking-wide text-washi/60">{parts.join(" · ")}</p>;
}

export function Photography() {
  const { lenisRef } = useMotion();
  const [view, setView] = useState<{ i: number; dir: number } | null>(null);
  const index = view?.i ?? null;
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const open = (i: number) => (e: React.MouseEvent<HTMLElement>) => {
    returnFocusRef.current = e.currentTarget;
    setView({ i, dir: 0 });
  };
  const step = useCallback((d: number) => {
    setView((v) => (v === null ? v : { i: (v.i + d + photos.length) % photos.length, dir: d }));
  }, []);

  const isOpen = index !== null;
  useEffect(() => {
    if (!isOpen) return;
    const lenis = lenisRef.current;
    lenis?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setView(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      lenis?.start();
      returnFocusRef.current?.focus();
    };
  }, [isOpen, lenisRef, step]);

  const current = index !== null ? photos[index] : null;

  return (
    <section
      id="photos"
      aria-labelledby="photos-title"
      data-build-section="photos"
      className="relative scroll-mt-[72px] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="03"
          eyebrow="Photography & Photo Editing"
          id="photos-title"
          title={
            <>
              Through the <span className="text-sienna">Lens</span>
            </>
          }
          aside="Photos I've shot and edited myself — mostly after rain, after dark, or very, very close."
        />

        <ul className="mt-14 columns-1 gap-4 sm:columns-2 lg:columns-3" aria-label="Photo gallery">
          {photos.map((p, i) => (
            <li key={p.src} className="mb-4 break-inside-avoid" data-build-part="">
              <figure>
                <button
                  type="button"
                  onClick={open(i)}
                  className="group relative block w-full overflow-hidden rounded-[18px] bg-ink text-left ring-1 ring-ink/10"
                  aria-label={`Open photo: ${p.title}`}
                >
                  <Image
                    src={p.src}
                    alt={p.caption}
                    width={p.width}
                    height={p.height}
                    sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw"
                    className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.045] group-focus-visible:scale-[1.045]"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent p-4 pt-14 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <span>
                      <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-washi/70">
                        {p.category}
                      </span>
                      <span className="display block text-2xl text-washi">{p.title}</span>
                    </span>
                    <span className="hand shrink-0 text-lg text-washi/80">view ↗</span>
                  </span>
                </button>
                <figcaption className="mt-2 flex items-baseline justify-between gap-3 px-1">
                  <span className="text-sm font-bold text-ink">{p.title}</span>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">{p.category}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {current && index !== null && (
          <motion.div
            className="fixed inset-0 z-[80] flex flex-col bg-ink/95 text-washi backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={`Photo ${index + 1} of ${photos.length}: ${current.title}`}
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="flex items-center justify-between px-4 py-3 sm:px-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-washi/60">
                {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
              </p>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setView(null)}
                className="grid h-11 w-11 place-items-center rounded-full bg-washi/10 hover:bg-washi hover:text-ink"
                aria-label="Close"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={current.src}
                  className="relative flex h-full w-full items-center justify-center"
                  initial={{ opacity: 0, x: (view?.dir ?? 0) * 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: (view?.dir ?? 0) * -60 }}
                  transition={{ type: "spring", stiffness: 260, damping: 30 }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.4}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -70) step(1);
                    else if (info.offset.x > 70) step(-1);
                  }}
                >
                  <Image
                    src={current.src}
                    alt={current.caption}
                    width={current.width}
                    height={current.height}
                    sizes="100vw"
                    draggable={false}
                    className="h-auto max-h-full w-auto max-w-full select-none rounded-lg object-contain"
                    style={{ maxHeight: "calc(100svh - 220px)" }}
                  />
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => step(-1)}
                className="absolute left-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-washi/10 hover:bg-washi hover:text-ink sm:grid"
                aria-label="Previous photo"
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                className="absolute right-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-washi/10 hover:bg-washi hover:text-ink sm:grid"
                aria-label="Next photo"
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="mx-auto w-full max-w-3xl px-5 pb-6 pt-4 text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-vermilion">{current.category}</p>
              <h3 className="display mt-1 text-3xl sm:text-4xl">{current.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-washi/80">{current.caption}</p>
              {current.edit && (
                <p className="hand mt-2 text-lg text-washi/70">
                  <span className="sr-only">Edit notes: </span>edit — {current.edit}
                </p>
              )}
              <div className="mt-2">
                <ExifLine photo={current} />
              </div>
              <div className="mt-4 flex justify-center gap-3 sm:hidden">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="grid h-11 w-11 place-items-center rounded-full bg-washi/10"
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="grid h-11 w-11 place-items-center rounded-full bg-washi/10"
                  aria-label="Next photo"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
