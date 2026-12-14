"use client";
import { useActionState, useState, useTransition } from "react";
import { deleteTreatment, setTreatmentStatus, updateTreatmentDetails } from "@/app/actions/treatments";
import { formatDateTime } from "@/lib/format";
import { FormMessage, SubmitButton } from "../form-bits";
import type { Treatment } from "@/lib/types";

const STATUS_STYLE: Record<Treatment["status"], string> = {
  zaplanowana: "bg-sky-50 text-sky-700",
  wykonana: "bg-emerald-50 text-emerald-700",
  odwołana: "bg-stone-100 text-stone-500 line-through",
};

export function TreatmentItem({ t }: { t: Treatment }) {
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [state, action] = useActionState(updateTreatmentDetails.bind(null, t.id), null);

  return (
    <li className="card space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{t.type}</p>
          <p className="muted">
            {formatDateTime(t.starts_at)} · {t.duration_min} min{t.price != null ? ` · ${Number(t.price).toFixed(2)} zł` : ""}
            {t.google_event_id ? " · w kalendarzu" : ""}
          </p>
        </div>
        <span className={`chip ${STATUS_STYLE[t.status]}`}>{t.status}</span>
      </div>

      {!editing && (t.materials || t.notes) && (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {t.materials && (
            <div>
              <dt className="text-xs text-stone-400 uppercase">Materiały</dt>
              <dd className="whitespace-pre-wrap">{t.materials}</dd>
            </div>
          )}
          {t.notes && (
            <div>
              <dt className="text-xs text-stone-400 uppercase">Notatki</dt>
              <dd className="whitespace-pre-wrap">{t.notes}</dd>
            </div>
          )}
        </dl>
      )}

      {editing && (
        <form action={action} className="grid gap-3 sm:grid-cols-2">
          <textarea name="materials" rows={3} defaultValue={t.materials ?? ""} className="input" placeholder="Użyte materiały" />
          <textarea name="notes" rows={3} defaultValue={t.notes ?? ""} className="input" placeholder="Notatki" />
          <div className="flex items-center gap-3 sm:col-span-2">
            <SubmitButton>Zapisz</SubmitButton>
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>
              Zamknij
            </button>
            <FormMessage state={state} />
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {t.status === "zaplanowana" && (
          <>
            <button className="btn-secondary" disabled={pending} onClick={() => start(() => setTreatmentStatus(t.id, "wykonana"))}>
              Oznacz jako wykonaną
            </button>
            <button className="btn-ghost" disabled={pending} onClick={() => start(() => setTreatmentStatus(t.id, "odwołana"))}>
              Odwołaj
            </button>
          </>
        )}
        {!editing && (
          <button className="btn-ghost" onClick={() => setEditing(true)}>
            Materiały i notatki
          </button>
        )}
        {confirmDelete ? (
          <>
            <button className="btn-danger" disabled={pending} onClick={() => start(() => deleteTreatment(t.id))}>
              Na pewno usuń
            </button>
            <button className="btn-ghost" onClick={() => setConfirmDelete(false)}>
              Anuluj
            </button>
          </>
        ) : (
          <button className="btn-ghost text-red-700" onClick={() => setConfirmDelete(true)}>
            Usuń
          </button>
        )}
      </div>
    </li>
  );
}
