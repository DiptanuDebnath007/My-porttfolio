"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, LoaderCircle, Send } from "lucide-react";
import { profile } from "@/data/portfolio";
import { SectionHeader } from "@/components/SectionHeader";
import { Magnetic } from "@/components/Magnetic";
import { sendContactEmail } from "@/lib/emailjs";

const PROJECT_TYPES = ["Web platform", "Mobile app", "Website", "Photography / editing", "Something else"];
const BUDGETS = ["< $5k", "$5k – $15k", "$15k – $40k", "$40k +", "Not sure yet"];

export function Contact() {
  const [copied, setCopied] = useState(false);
  const [types, setTypes] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  // Sends the brief straight to the inbox through EmailJS (see src/lib/emailjs.ts).
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    // Honeypot: real people never see or fill this field.
    if (String(data.get("company_website") ?? "").trim()) {
      setStatus("sent");
      return;
    }
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const budget = String(data.get("budget") ?? "").trim() || "Not specified";
    const scope = types.join(", ") || "Not specified";
    if (!name || !email || !message) {
      setError("Please fill in your name, email and a message.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    setError("");
    try {
      await sendContactEmail({
        name,
        email,
        subject: `Portfolio brief from ${name}${types.length ? ` — ${scope}` : ""}`,
        scope,
        budget,
        message: `${message}\n\n—\nProject type: ${scope}\nBudget: ${budget}\nReply to: ${email}`,
      });
      form.reset();
      setTypes([]);
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  };

  const field =
    "mt-2 w-full rounded-2xl border border-hairline bg-washi/70 px-4 text-[15px] font-medium text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none";

  return (
    <section id="contact" aria-labelledby="contact-title" data-build-section="contact" className="relative scroll-mt-[72px] pb-28 pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <SectionHeader
          index="06"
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
          <div data-build-part="" className="lg:col-span-5">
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
            data-build-part=""
            onSubmit={onSubmit}
            className="ink-card relative rounded-[26px] bg-washi/60 p-5 backdrop-blur-[2px] sm:p-8 lg:col-span-7"
            aria-describedby="brief-note"
            aria-busy={status === "sending"}
          >
            <h3 className="display text-3xl text-ink">Project brief</h3>
            <p id="brief-note" className="hand text-xl text-ink-muted">
              lands straight in my inbox — I usually reply within two days
            </p>
            {/* Honeypot for spam bots: hidden from people and assistive tech. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                Leave this empty
                <input name="company_website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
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
                  disabled={status === "sending"}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-vermilion px-7 text-sm font-bold text-washi transition-colors hover:bg-ink disabled:cursor-wait disabled:opacity-70"
                >
                  {status === "sending" ? (
                    <>
                      Sending <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Send brief <Send size={16} aria-hidden="true" />
                    </>
                  )}
                </button>
              </Magnetic>
              <div className="min-h-5 text-sm" role="status" aria-live="polite">
                {status === "sent" && (
                  <p className="flex items-center gap-1.5 font-bold text-moss">
                    <Check size={16} aria-hidden="true" /> Thanks — your message is on its way. I&apos;ll be in touch soon.
                  </p>
                )}
                {status === "error" && (
                  <p className="text-vermilion">
                    Couldn&apos;t send that: {error}{" "}
                    <a href={`mailto:${profile.email}`} className="font-bold underline underline-offset-2">
                      Email me directly
                    </a>
                    .
                  </p>
                )}
              </div>
            </div>
          </form>
        </div>

        <footer data-build-part="" className="mt-24 flex flex-col gap-4 border-t border-hairline pt-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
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
