"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Send } from "lucide-react";
import { profile } from "@/data/portfolio";
import { SectionHeader } from "@/components/SectionHeader";
import { Magnetic } from "@/components/Magnetic";

const PROJECT_TYPES = ["Website", "Web app", "Creative / motion", "Design system", "Something else"];
const BUDGETS = ["< $5k", "$5k – $15k", "$15k – $40k", "$40k +", "Not sure yet"];

export function Contact() {
  const [copied, setCopied] = useState(false);
  const [types, setTypes] = useState<string[]>([]);
  const [sent, setSent] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  // No backend: compose the brief into an email the visitor sends themselves.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "");
    const body = [
      `Name: ${name}`,
      `Email: ${data.get("email") ?? ""}`,
      `Project type: ${types.join(", ") || "—"}`,
      `Budget: ${data.get("budget") ?? "—"}`,
      "",
      String(data.get("message") ?? ""),
    ].join("\n");
    const subject = `Project brief from ${name || "a visitor"}`;
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const field =
    "mt-2 w-full rounded-2xl border border-hairline bg-washi/70 px-4 text-[15px] font-medium text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none";

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative scroll-mt-[72px] pb-16 pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="04"
          eyebrow="Contact & Collaboration"
          id="contact-title"
          title={
            <>
              Let&apos;s <span className="text-vermilion">Talk</span>
            </>
          }
          aside="Tell me about the thing you want to make. I usually reply within two working days."
        />

        <div className="mt-14 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-muted">Write directly</p>
            <a
              href={`mailto:${profile.email}`}
              className="display mt-3 block break-all text-[clamp(2rem,4.4vw,3.6rem)] text-ink brush-link"
            >
              {profile.email}
            </a>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/25 px-5 text-sm font-bold hover:border-ink"
                aria-live="polite"
              >
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? "Copied" : "Copy email"}
              </button>
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-washi hover:bg-vermilion"
              >
                Open mail app <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>

            <p className="mt-12 text-xs font-bold uppercase tracking-[0.2em] text-ink-muted">Elsewhere</p>
            <ul className="mt-3 border-t border-hairline">
              {profile.socials.map((s) => (
                <li key={s.label} className="border-b border-hairline">
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-h-14 items-center justify-between text-lg font-bold text-ink transition-[padding] duration-300 hover:pl-2"
                  >
                    {s.label}
                    <ArrowUpRight
                      size={18}
                      className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-vermilion"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-ink-muted">{profile.location}</p>
          </div>

          <form
            onSubmit={onSubmit}
            className="ink-card rounded-[26px] bg-washi/60 p-5 backdrop-blur-[2px] sm:p-8 lg:col-span-7"
            aria-describedby="brief-note"
          >
            <h3 className="display text-3xl text-ink">Project brief</h3>
            <p id="brief-note" className="hand text-xl text-ink-muted">
              opens your mail app with everything filled in
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-bold text-ink">
                Name
                <input name="name" required autoComplete="name" className={`${field} h-12`} placeholder="Your name" />
              </label>
              <label className="block text-sm font-bold text-ink">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className={`${field} h-12`}
                  placeholder="you@studio.com"
                />
              </label>
            </div>

            <fieldset className="mt-6">
              <legend className="text-sm font-bold text-ink">What are we making?</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {PROJECT_TYPES.map((t) => {
                  const on = types.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTypes((prev) => (on ? prev.filter((x) => x !== t) : [...prev, t]))}
                      className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
                        on ? "border-ink bg-ink text-washi" : "border-hairline text-ink-muted hover:border-ink/50"
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <label className="mt-6 block text-sm font-bold text-ink">
              Budget
              <select name="budget" defaultValue="" className={`${field} h-12 appearance-none`}>
                <option value="" disabled>
                  Choose a range
                </option>
                {BUDGETS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-6 block text-sm font-bold text-ink">
              Message
              <textarea
                name="message"
                required
                rows={5}
                className={`${field} resize-y py-3 leading-relaxed`}
                placeholder="A few lines about the project, timeline and what success looks like."
              />
            </label>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Magnetic>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-vermilion px-7 text-sm font-bold text-washi transition-colors hover:bg-ink"
                >
                  Send brief <Send size={16} aria-hidden="true" />
                </button>
              </Magnetic>
              <p className="text-sm text-ink-muted" role="status">
                {sent ? "Your mail app should open with the brief ready to send." : ""}
              </p>
            </div>
          </form>
        </div>

        <footer className="mt-24 flex flex-col gap-4 border-t border-hairline pt-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {profile.firstName} {profile.lastName}. Made with ink, code &amp; patience.
          </p>
          <a href="#top" className="inline-flex min-h-11 items-center gap-1.5 font-bold text-ink brush-link">
            Back to top ↑
          </a>
        </footer>
      </div>
    </section>
  );
}
