"use client";
import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "../form-bits";
import type { ActionResult } from "@/lib/types";

type Action = (prev: unknown, fd: FormData) => Promise<ActionResult>;

/** RODO: eksport danych klientki i trwałe usunięcie karty. */
export function DangerZone({ clientId, deleteAction }: { clientId: string; deleteAction: Action }) {
  const [state, action] = useActionState(deleteAction, null);
  const [open, setOpen] = useState(false);
  return (
    <section className="card space-y-4">
      <h2 className="h2 text-xl">Dane osobowe (RODO)</h2>
      <div className="flex flex-wrap gap-3">
        <a href={`/api/clients/${clientId}/export`} className="btn-secondary" download>
          Eksportuj dane (JSON)
        </a>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="btn-danger">
            Usuń klientkę i wszystkie dane
          </button>
        )}
      </div>
      {open && (
        <form action={action} className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-4">
          <p className="text-sm text-red-800">
            Operacja jest nieodwracalna: usunie kartę, wywiad, zabiegi, zdjęcia, podpisane zgody (PDF), zalecenia, notatki
            oraz przyszłe wizyty z Google Calendar. Przed usunięciem rozważ eksport – część dokumentów (np. zgody) możesz
            mieć obowiązek przechowywać do czasu przedawnienia roszczeń.
          </p>
          <label className="block">
            <span className="label">Wpisz USUŃ, aby potwierdzić</span>
            <input name="confirm" className="input max-w-xs" autoComplete="off" />
          </label>
          <div className="flex items-center gap-3">
            <SubmitButton className="btn bg-red-600 text-white hover:bg-red-700" pendingText="Usuwanie…">
              Usuń trwale
            </SubmitButton>
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              Anuluj
            </button>
            <FormMessage state={state} />
          </div>
        </form>
      )}
    </section>
  );
}
