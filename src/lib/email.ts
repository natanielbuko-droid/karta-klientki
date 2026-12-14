import "server-only";
import { env, business } from "@/lib/env";

/**
 * Wysyłka e-mail przez Resend (https://resend.com) – prosty REST, darmowy plan
 * wystarcza dla jednej kosmetyczki. Gdy RESEND_API_KEY nie jest ustawiony,
 * aplikacja proponuje wysyłkę z własnej poczty (link mailto:).
 */
export function emailConfigured() {
  return Boolean(env.resend.apiKey && env.resend.from);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendEmail(opts: { to: string; subject: string; text: string }) {
  if (!emailConfigured()) throw new Error("Wysyłka e-mail nie jest skonfigurowana (RESEND_API_KEY, EMAIL_FROM).");

  const html = `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#2a2a2e;line-height:1.6">
    <h2 style="color:#9e736b;font-weight:normal">${escapeHtml(business.name)}</h2>
    <div style="white-space:pre-wrap;font-family:Arial,sans-serif;font-size:15px">${escapeHtml(opts.text)}</div>
    <p style="color:#888;font-size:12px;margin-top:32px">${escapeHtml(
      [business.name, business.phone, business.email].filter(Boolean).join(" · "),
    )}</p></div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.resend.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.resend.from,
      to: [opts.to],
      reply_to: business.email || undefined,
      subject: opts.subject,
      text: opts.text,
      html,
    }),
  });
  if (!res.ok) throw new Error(`Nie udało się wysłać e-maila (${res.status}).`);
}
