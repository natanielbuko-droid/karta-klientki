"use client";
import { useActionState, useEffect, useRef, useTransition } from "react";
import { addNote, deleteNote } from "@/app/actions/notes";
import { formatDateTime } from "@/lib/format";
import { FormMessage, SubmitButton } from "../form-bits";
import type { Note } from "@/lib/types";

/** Prywatne notatki – widoczne tylko dla kosmetyczki. */
export function NotesPanel({ clientId, notes }: { clientId: string; notes: Note[] }) {
  const [state, action] = useActionState(addNote.bind(null, clientId), null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <div className="space-y-4">
      <form ref={form} action={action} className="card space-y-3">
        <h2 className="h2 text-xl">Notatki prywatne</h2>
        <p className="muted">Klientka nie widzi tych notatek. Nie są dołączane do zgód ani e-maili.</p>
        <textarea name="content" rows={3} required className="input" placeholder="Np. preferowane godziny, uwagi o pracy przy kącikach…" />
        <div className="flex items-center gap-3">
          <SubmitButton>Dodaj notatkę</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
      <ul className="space-y-3">
        {notes.map((n) => (
          <li key={n.id} className="card flex gap-4">
            <div className="flex-1">
              <p className="text-xs text-stone-400">{formatDateTime(n.created_at)}</p>
              <p className="mt-1 whitespace-pre-wrap">{n.content}</p>
            </div>
            <button
              className="btn-ghost self-start text-xs"
              disabled={pending}
              onClick={() => start(() => deleteNote(n.id, clientId))}
              aria-label="Usuń notatkę"
            >
              Usuń
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
