"use client";
import { useActionState } from "react";
import { PREFERENCE_FIELDS, type Preferences } from "@/lib/domain";
import { FormMessage, SubmitButton } from "../form-bits";
import type { ActionResult } from "@/lib/types";

type Action = (prev: unknown, fd: FormData) => Promise<ActionResult>;

/** Preferencje rzęs – pola z listą podpowiedzi (datalist), można wpisać własną wartość. */
export function PreferencesForm({ prefs, action }: { prefs: Preferences; action: Action }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="h2 text-xl">Preferencje rzęs</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PREFERENCE_FIELDS.map((f) => (
          <label key={f.key}>
            <span className="label">{f.label}</span>
            <input name={f.key} list={`pref-${f.key}`} defaultValue={prefs[f.key] ?? ""} className="input" autoComplete="off" />
            <datalist id={`pref-${f.key}`}>
              {f.options.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </label>
        ))}
      </div>
      <label className="block">
        <span className="label">Uwagi do stylizacji</span>
        <textarea name="notes" rows={2} defaultValue={prefs.notes ?? ""} className="input" />
      </label>
      <div className="flex items-center gap-4">
        <SubmitButton>Zapisz preferencje</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
