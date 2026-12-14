"use client";
import { useCallback, useState, useTransition } from "react";
import { HEALTH_QUESTIONS, type Health } from "@/lib/domain";
import type { ConsentSection } from "@/lib/templates/consents";
import type { ActionResult } from "@/lib/types";
import { SignaturePad } from "./signature-pad";

type Accepted = Record<ConsentSection["key"], boolean>;

export type ConsentFormInitial = {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  email?: string | null;
  health?: Health;
};

/**
 * Formularz klientki w 4 krokach: dane → wywiad → zgody → podpis.
 * Używany w formularzu publicznym (link) i w salonie (tablet).
 * submit – akcja serwerowa przypięta do tokenu lub klientki.
 */
export function ConsentForm({
  sections,
  initial,
  submit,
  onDone,
}: {
  sections: ConsentSection[];
  initial?: ConsentFormInitial;
  submit: (payload: unknown) => Promise<ActionResult>;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState(initial?.firstName ?? "");
  const [lastName, setLastName] = useState(initial?.lastName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [health, setHealth] = useState<Health>(initial?.health ?? {});
  const [accepted, setAccepted] = useState<Accepted>({ rodo_info: false, health_data: false, treatment: false, photos: false });
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const onSignature = useCallback((v: string | null) => setSignature(v), []);

  const steps = ["Dane", "Wywiad", "Zgody", "Podpis"];

  function validate(s: number): string | null {
    if (s === 0) {
      if (!firstName.trim() || !lastName.trim()) return "Podaj imię i nazwisko.";
      if (phone.replace(/\D/g, "").length < 6) return "Podaj numer telefonu.";
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return "Sprawdź adres e-mail.";
    }
    if (s === 1) {
      const missing = HEALTH_QUESTIONS.find((q) => typeof health[q.key]?.answer !== "boolean");
      if (missing) return "Odpowiedz na wszystkie pytania (Tak/Nie).";
    }
    if (s === 2) {
      const req = sections.filter((x) => x.required && !accepted[x.key]);
      if (req.length) return "Zaznacz wymagane zgody, aby kontynuować.";
    }
    if (s === 3 && !signature) return "Złóż podpis w polu poniżej.";
    return null;
  }

  function next() {
    const err = validate(step);
    setError(err);
    if (!err) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function send() {
    const err = validate(3);
    setError(err);
    if (err) return;
    start(async () => {
      const res = await submit({ firstName, lastName, phone, email, health, accepted, signature });
      if (res.ok) onDone();
      else setError(res.error);
    });
  }

  function setAnswer(key: string, answer: boolean) {
    setHealth((h) => ({ ...h, [key]: { ...h[key], answer } }));
  }
  function setDetails(key: string, details: string) {
    setHealth((h) => ({ ...h, [key]: { ...h[key], answer: h[key]?.answer ?? true, details } }));
  }

  return (
    <div className="space-y-6">
      {/* Pasek kroków */}
      <ol className="flex gap-2" aria-label="Postęp">
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={`h-1.5 rounded-full ${i <= step ? "bg-accent-500" : "bg-stone-200"}`} />
            <span className={`mt-1.5 block text-xs ${i === step ? "font-medium text-accent-700" : "text-stone-400"}`}>
              {i + 1}. {s}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="space-y-4">
          <h2 className="h2">Twoje dane</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Imię *</span>
              <input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
            </label>
            <label>
              <span className="label">Nazwisko *</span>
              <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
            </label>
            <label>
              <span className="label">Telefon *</span>
              <input className="input" type="tel" inputMode="tel" value={phone ?? ""} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            </label>
            <label>
              <span className="label">E-mail (do zaleceń po zabiegu)</span>
              <input className="input" type="email" inputMode="email" value={email ?? ""} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div>
            <h2 className="h2">Wywiad zdrowotny</h2>
            <p className="muted">Odpowiedzi pomagają bezpiecznie wykonać zabieg. Widzi je wyłącznie stylistka.</p>
          </div>
          <ul className="space-y-3">
            {HEALTH_QUESTIONS.map((q) => {
              const a = health[q.key];
              return (
                <li key={q.key} className="card p-4">
                  <p className="text-[15px] leading-snug">{q.label}</p>
                  <div className="mt-3 flex gap-2">
                    {[
                      { v: false, t: "Nie" },
                      { v: true, t: "Tak" },
                    ].map((o) => (
                      <button
                        key={o.t}
                        type="button"
                        onClick={() => setAnswer(q.key, o.v)}
                        aria-pressed={a?.answer === o.v}
                        className={`btn min-w-24 border ${
                          a?.answer === o.v
                            ? o.v
                              ? "border-amber-400 bg-amber-50 text-amber-800"
                              : "border-accent-500 bg-accent-100 text-accent-700"
                            : "border-stone-300 bg-white text-stone-600"
                        }`}
                      >
                        {o.t}
                      </button>
                    ))}
                  </div>
                  {a?.answer === true && q.detailsHint && (
                    <input
                      className="input mt-3"
                      placeholder={q.detailsHint}
                      value={a.details ?? ""}
                      onChange={(e) => setDetails(q.key, e.target.value)}
                      maxLength={500}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <h2 className="h2">Zgody</h2>
          {sections.map((s) => (
            <div key={s.key} className="card space-y-3">
              <h3 className="font-medium">{s.title}</h3>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1 text-sm leading-relaxed text-stone-600">
                {s.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              {s.checkbox && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-accent-50 p-3">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-6 shrink-0 accent-accent-600"
                    checked={accepted[s.key]}
                    onChange={(e) => setAccepted((a) => ({ ...a, [s.key]: e.target.checked }))}
                  />
                  <span className="text-sm">
                    {s.checkbox} {s.required ? <span className="text-accent-700">*</span> : <span className="text-stone-400">(opcjonalnie)</span>}
                  </span>
                </label>
              )}
            </div>
          ))}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-4">
          <h2 className="h2">Podpis</h2>
          <p className="muted">
            Podpisując, potwierdzam prawdziwość danych w wywiadzie i akceptuję zaznaczone zgody. Dokument PDF zostanie
            zapisany w karcie klientki.
          </p>
          <SignaturePad onChange={onSignature} />
          <p className="text-sm text-stone-600">
            {firstName} {lastName} · {new Date().toLocaleDateString("pl-PL")}
          </p>
        </section>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="flex justify-between gap-3 pb-[env(safe-area-inset-bottom)]">
        {step > 0 ? (
          <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-secondary" disabled={pending}>
            Wstecz
          </button>
        ) : (
          <span />
        )}
        {step < 3 ? (
          <button type="button" onClick={next} className="btn-primary">
            Dalej
          </button>
        ) : (
          <button type="button" onClick={send} className="btn-primary" disabled={pending}>
            {pending ? "Wysyłanie…" : "Podpisz i wyślij"}
          </button>
        )}
      </div>
    </div>
  );
}
