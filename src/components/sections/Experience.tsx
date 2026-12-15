"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { experience, recognition } from "@/data/portfolio";
import { SectionHeader } from "@/components/SectionHeader";

export function Experience() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="journey" aria-labelledby="journey-title" data-build-section="journey" className="relative scroll-mt-[72px] py-24 sm:py-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="05"
          eyebrow="Experience & Recognition"
          id="journey-title"
          title={
            <>
              The <span className="text-sienna">Journey</span>
            </>
          }
          aside="A short timeline of where I’ve worked, and a few moments I’m proud of."
        />

        <div className="mt-14 grid gap-14 lg:grid-cols-12 lg:gap-12">
          {/* Timeline accordion */}
          <ol data-build-part="" className="relative lg:col-span-7">
            <span className="absolute bottom-4 left-[7px] top-4 w-px bg-ink/15" aria-hidden="true" />
            {experience.map((role, i) => {
              const isOpen = openIndex === i;
              const panelId = `role-panel-${i}`;
              const buttonId = `role-button-${i}`;
              return (
                <li key={role.company + role.period} className="relative pl-10">
                  <span
                    className={`absolute left-0 top-7 h-[15px] w-[15px] rounded-full border-2 transition-colors ${
                      isOpen ? "border-vermilion bg-vermilion" : "border-ink/40 bg-washi"
                    }`}
                    aria-hidden="true"
                  />
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : i)}
                      className="group flex w-full items-start justify-between gap-4 border-b border-hairline py-5 text-left"
                    >
                      <span>
                        <span className="block text-xs font-bold uppercase tracking-[0.18em] text-ink-muted">
                          {role.period} · {role.location}
                        </span>
                        <span className="display mt-2 block text-3xl text-ink sm:text-4xl">{role.title}</span>
                        <span className="mt-1 block text-sm font-bold text-vermilion">{role.company}</span>
                      </span>
                      <span
                        className={`mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline transition-transform duration-300 group-hover:border-ink/50 ${
                          isOpen ? "rotate-45" : ""
                        }`}
                        aria-hidden="true"
                      >
                        <Plus size={18} />
                      </span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pb-6 pt-4">
                          <p className="max-w-2xl text-base leading-relaxed text-ink-muted">{role.summary}</p>
                          <ul className="mt-4 space-y-2">
                            {role.highlights.map((h) => (
                              <li key={h} className="flex gap-3 text-[15px] text-ink">
                                <span className="mt-2.5 h-px w-4 shrink-0 bg-vermilion" aria-hidden="true" />
                                {h}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>

          {/* Recognition table */}
          <div data-build-part="" className="lg:col-span-5">
            <h3 className="display text-3xl text-ink">Recognition</h3>
            <p className="hand text-xl text-ink-muted">awards, certificates &amp; small milestones</p>
            <table className="mt-6 w-full border-collapse text-left">
              <caption className="sr-only">Awards, certifications and milestones</caption>
              <thead>
                <tr className="border-b border-ink/40 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                  <th scope="col" className="py-3 pr-3 font-bold">Year</th>
                  <th scope="col" className="py-3 pr-3 font-bold">Title</th>
                  <th scope="col" className="hidden py-3 font-bold sm:table-cell">Type</th>
                </tr>
              </thead>
              <tbody>
                {recognition.map((r) => (
                  <tr key={r.title + r.year} className="border-b border-hairline transition-colors hover:bg-ink/[0.03]">
                    <td className="py-4 pr-3 align-top text-sm font-bold text-ink-muted">{r.year}</td>
                    <td className="py-4 pr-3 align-top">
                      <span className="block text-[15px] font-bold text-ink">{r.title}</span>
                      <span className="block text-sm text-ink-muted">{r.issuer}</span>
                    </td>
                    <td className="hidden py-4 align-top sm:table-cell">
                      <span className="rounded-full border border-hairline px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                        {r.kind}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
