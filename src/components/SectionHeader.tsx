import type { ReactNode } from "react";
import { InkHeading } from "@/components/InkHeading";

export function SectionHeader({
  index,
  eyebrow,
  title,
  aside,
  id,
}: {
  index: string;
  eyebrow: string;
  title: ReactNode;
  aside?: ReactNode;
  id: string;
}) {
  return (
    <div data-build-part="" className="grid gap-6 border-t border-hairline pt-6 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-8">
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-ink-muted">
          <span className="text-vermilion">{index}</span>
          <span className="h-px w-10 bg-ink/25" aria-hidden="true" />
          {eyebrow}
        </p>
        <InkHeading as="h2" id={id} className="display mt-4 text-[clamp(3.25rem,9vw,8.5rem)] text-ink">
          {title}
        </InkHeading>
      </div>
      {aside && <div className="text-base leading-relaxed text-ink-muted lg:col-span-4 lg:pb-3">{aside}</div>}
    </div>
  );
}
