import { skillGroups } from "@/data/portfolio";
import { SectionHeader } from "@/components/SectionHeader";

export function Skills() {
  return (
    <section id="craft" aria-labelledby="craft-title" data-build-section="craft" className="relative scroll-mt-[72px] py-24 sm:py-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="02"
          eyebrow="Skills & Craft"
          id="craft-title"
          title={
            <>
              Skills &amp; <span className="text-moss">Craft</span>
            </>
          }
          aside="The stack I reach for to take a product from schema to store listing — and the crafts I love outside it."
        />

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {skillGroups.map((group, gi) => (
            <article
              data-build-part=""
              key={group.title}
              className="ink-card group relative overflow-hidden rounded-[22px] bg-washi/60 p-6 backdrop-blur-[2px] sm:p-8"
            >
              <span
                className="pointer-events-none absolute -right-4 -top-6 select-none text-[9rem] font-black leading-none text-ink/[0.05] transition-colors duration-500 group-hover:text-vermilion/15"
                aria-hidden="true"
              >
                {group.kanji}
              </span>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-vermilion">0{gi + 1}</p>
              <h3 className="display mt-3 text-4xl text-ink">{group.title}</h3>
              <p className="hand mt-1 text-xl text-ink-muted">{group.note}</p>
              <ul className="mt-6 border-t border-hairline">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="flex min-h-12 items-center justify-between border-b border-hairline text-[15px] font-semibold text-ink transition-[padding,color] duration-300 hover:pl-2 hover:text-vermilion"
                  >
                    {item}
                    <span className="h-1.5 w-1.5 rounded-full bg-ink/20" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
