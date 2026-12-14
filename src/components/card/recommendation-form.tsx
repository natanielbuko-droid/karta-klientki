"use client";
import { useActionState, useState } from "react";
import { RECOMMENDATION_TEMPLATES } from "@/lib/templates/recommendations";
import { FormMessage, SubmitButton } from "../form-bits";
import type { ActionResult } from "@/lib/types";

type Action = (prev: unknown, fd: FormData) => Promise<ActionResult>;

/**
 * Zalecenia pozabiegowe: wybór szablonu → edycja → wysyłka e-mailem (Resend)
 * lub otwarcie w aplikacji pocztowej (mailto), z zapisem w karcie.
 */
export function RecommendationForm({
  action,
  email,
  emailEnabled,
  businessName,
}: {
  action: Action;
  email: string | null;
  emailEnabled: boolean;
  businessName: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const [key, setKey] = useState(RECOMMENDATION_TEMPLATES[0].key);
  const tpl = RECOMMENDATION_TEMPLATES.find((t) => t.key === key)!;
  const [title, setTitle] = useState(tpl.title);
  const [content, setContent] = useState(tpl.content);
  const [to, setTo] = useState(email ?? "");

  function pick(k: string) {
    const t = RECOMMENDATION_TEMPLATES.find((x) => x.key === k)!;
    setKey(k);
    setTitle(t.title);
    setContent(t.content);
  }

  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(`${title} – ${businessName}`)}&body=${encodeURIComponent(content)}`;

  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="h2 text-xl">Zalecenia pozabiegowe</h2>
      <div className="flex flex-wrap gap-2">
        {RECOMMENDATION_TEMPLATES.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => pick(t.key)}
            className={`btn border text-xs ${key === t.key ? "border-accent-400 bg-accent-100 text-accent-700" : "border-stone-200 text-stone-600"}`}
          >
            {t.title.replace("Zalecenia po ", "")}
          </button>
        ))}
      </div>
      <input type="hidden" name="templateKey" value={key} />
      <label className="block">
        <span className="label">Tytuł</span>
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} className="input" />
      </label>
      <label className="block">
        <span className="label">Treść (możesz edytować)</span>
        <textarea name="content" rows={14} value={content} onChange={(e) => setContent(e.target.value)} className="input font-mono text-sm leading-relaxed" />
      </label>
      <label className="block">
        <span className="label">E-mail klientki</span>
        <input name="email" type="email" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        {emailEnabled && (
          <SubmitButton name="send" value="email" pendingText="Wysyłanie…">
            Wyślij e-mailem
          </SubmitButton>
        )}
        {!emailEnabled && to && (
          <a href={mailto} className="btn-primary">
            Otwórz w poczcie
          </a>
        )}
        <SubmitButton name="send" value="zapisz" className="btn-secondary">
          {emailEnabled ? "Tylko zapisz w karcie" : "Zapisz w karcie"}
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
