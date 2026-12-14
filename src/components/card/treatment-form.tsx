"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { TREATMENT_TYPES } from "@/lib/domain";
import { FormMessage, SubmitButton } from "../form-bits";
import type { ActionResult } from "@/lib/types";

type Action = (prev: unknown, fd: FormData) => Promise<ActionResult>;

/** Dodawanie wizyty (planowanej → Google Calendar) lub wykonanego zabiegu. */
export function TreatmentForm({ action, calendarConnected }: { action: Action; calendarConnected: boolean }) {
  const [state, formAction] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"zaplanowana" | "wykonana">("zaplanowana");
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="h2 text-xl">Nowa wizyta / zabieg</h2>
        <div className="flex rounded-full bg-stone-100 p-1 text-sm">
          {(["zaplanowana", "wykonana"] as const).map((s) => (
            <label key={s} className={`cursor-pointer rounded-full px-4 py-2 ${status === s ? "bg-white shadow-sm" : "text-stone-500"}`}>
              <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" />
              {s === "zaplanowana" ? "Planowana wizyta" : "Wykonany zabieg"}
            </label>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="label">Data</span>
          <input name="date" type="date" defaultValue={today} required className="input" />
        </label>
        <label>
          <span className="label">Godzina</span>
          <input name="time" type="time" defaultValue="10:00" step={900} required className="input" />
        </label>
        <label>
          <span className="label">Czas (min)</span>
          <input name="durationMin" type="number" min={5} max={600} step={5} defaultValue={120} className="input" />
        </label>
        <label>
          <span className="label">Cena (zł)</span>
          <input name="price" type="number" min={0} step="0.01" inputMode="decimal" className="input" />
        </label>
      </div>
      <label className="block">
        <span className="label">Rodzaj zabiegu</span>
        <input name="type" list="treatment-types" required className="input" defaultValue={TREATMENT_TYPES[0]} />
        <datalist id="treatment-types">
          {TREATMENT_TYPES.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </label>
      {status === "wykonana" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Użyte materiały</span>
            <textarea name="materials" rows={3} className="input" placeholder="Klej, skręt, grubość, długości, płatki…" />
          </label>
          <label>
            <span className="label">Notatki z zabiegu</span>
            <textarea name="notes" rows={3} className="input" placeholder="Retencja, reakcje, uwagi na kolejny raz…" />
          </label>
        </div>
      )}
      {status === "zaplanowana" && (
        <>
          <input type="hidden" name="materials" value="" />
          <label className="block">
            <span className="label">Notatka do wizyty</span>
            <input name="notes" className="input" />
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="addToCalendar" defaultChecked={calendarConnected} disabled={!calendarConnected} className="size-5 accent-accent-600" />
            {calendarConnected ? "Dodaj do Google Calendar" : "Google Calendar nie jest połączony (Ustawienia)"}
          </label>
        </>
      )}
      <div className="flex items-center gap-4">
        <SubmitButton>Zapisz</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
