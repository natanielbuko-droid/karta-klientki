"use client";
import { useState, useTransition } from "react";
import { createFormLink } from "@/app/actions/form-links";
import { formatDate } from "@/lib/format";

/**
 * „Wyślij formularz klientce” – generuje jednorazowy link (7 dni)
 * i pozwala go skopiować lub wysłać SMS-em / WhatsAppem / systemowym „Udostępnij”.
 */
export function SendFormLink({
  clientId,
  phone,
  label = "Wyślij formularz klientce",
  className = "btn-secondary",
}: {
  clientId?: string;
  phone?: string | null;
  label?: string;
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const message = link
    ? `Dzień dobry! Przed wizytą proszę o wypełnienie krótkiej karty klientki i zgód: ${link.url}`
    : "";
  const tel = phone?.replace(/[^\d+]/g, "") ?? "";

  function generate() {
    setError(null);
    start(async () => {
      const res = await createFormLink(clientId ?? null);
      if (res.ok && res.data) setLink(res.data);
      else if (!res.ok) setError(res.error);
    });
  }

  async function copy() {
    if (!link) return;
    await navigator.clipboard.writeText(link.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    if (link && navigator.share) {
      try {
        await navigator.share({ title: "Karta klientki", text: message });
      } catch {
        /* anulowano */
      }
    }
  }

  if (!link) {
    return (
      <div>
        <button type="button" onClick={generate} disabled={pending} className={className}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
          {pending ? "Generowanie…" : label}
        </button>
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-accent-200 bg-accent-50 p-4">
      <p className="text-sm font-medium text-accent-700">
        Link jednorazowy, ważny do {formatDate(link.expiresAt)}
      </p>
      <input readOnly value={link.url} className="input text-xs" onFocus={(e) => e.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="btn-primary">
          {copied ? "Skopiowano ✓" : "Kopiuj link"}
        </button>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button type="button" onClick={share} className="btn-secondary">
            Udostępnij…
          </button>
        )}
        <a className="btn-secondary" href={`sms:${tel}?&body=${encodeURIComponent(message)}`}>
          SMS
        </a>
        <a
          className="btn-secondary"
          href={`https://wa.me/${tel.replace("+", "")}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          WhatsApp
        </a>
        <button type="button" onClick={() => setLink(null)} className="btn-ghost">
          Zamknij
        </button>
      </div>
    </div>
  );
}
