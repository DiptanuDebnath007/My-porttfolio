/**
 * EmailJS — sends the contact form straight to your inbox, no backend needed.
 *
 * These are the same service, template and public key the previous portfolio used.
 * EmailJS public keys are meant to ship in browser code; protect the account in the
 * EmailJS dashboard instead (Account → Security → allowed domains, and rate limits).
 *
 * To rotate them without touching code, set these in Vercel → Settings → Environment
 * Variables (and in .env.local for development):
 *   NEXT_PUBLIC_EMAILJS_SERVICE_ID, NEXT_PUBLIC_EMAILJS_TEMPLATE_ID, NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
 */
export const EMAILJS_CONFIG = {
  serviceId: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || "service_ce5q0u8",
  templateId: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || "template_9j2b19l",
  publicKey: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || "Gy0LvzmW_5SBLQm6e",
};

const ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

export type ContactPayload = {
  name: string;
  email: string;
  subject: string;
  scope: string;
  budget: string;
  message: string;
};

/**
 * Sends one message through the EmailJS REST API.
 * The template parameters mirror the old site, so the existing EmailJS template
 * keeps working whichever variable names it uses ({{name}}, {{from_name}}, {{user_email}}, …).
 */
export async function sendContactEmail(p: ContactPayload): Promise<void> {
  const template_params = {
    name: p.name,
    user_name: p.name,
    from_name: p.name,
    email: p.email,
    user_email: p.email,
    reply_to: p.email,
    subject: p.subject,
    user_subject: p.subject,
    message: p.message,
    user_message: p.message,
    selected_scope: p.scope,
    scope: p.scope,
    discipline: p.scope,
    project_scope: p.scope,
    project_discipline: p.scope,
    budget: p.budget,
  };

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EMAILJS_CONFIG.serviceId,
        template_id: EMAILJS_CONFIG.templateId,
        user_id: EMAILJS_CONFIG.publicKey,
        template_params,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).trim();
      throw new Error(detail || `EmailJS responded with ${res.status}`);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("The request timed out. Please check your connection and try again.");
    }
    throw err;
  } finally {
    window.clearTimeout(timeout);
  }
}
