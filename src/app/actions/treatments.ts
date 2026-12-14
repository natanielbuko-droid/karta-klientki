"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { createVisitEvent, deleteVisitEvent, getConnection, updateVisitEvent } from "@/lib/google";
import { healthWarnings, TREATMENT_STATUSES } from "@/lib/domain";
import { fullName, warsawLocalToIso } from "@/lib/format";
import type { ActionResult, Client } from "@/lib/types";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Podaj datę"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Podaj godzinę"),
  durationMin: z.coerce.number().int().min(5).max(600),
  type: z.string().trim().min(1, "Wybierz rodzaj zabiegu").max(120),
  status: z.enum(TREATMENT_STATUSES),
  materials: z.string().trim().max(2000),
  notes: z.string().trim().max(4000),
  price: z.union([z.literal(""), z.coerce.number().min(0).max(100000)]),
  addToCalendar: z.string().optional(),
});

/**
 * Dodanie wizyty/zabiegu. Jeśli wizyta jest w przyszłości i kalendarz Google
 * jest połączony – automatycznie tworzy wydarzenie „Imię Nazwisko – Przedłużanie rzęs”.
 */
export async function addTreatment(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Błędne dane." };
  const d = parsed.data;
  const { supabase, user } = await requireUser();

  const { data: client } = await supabase.from("clients").select("*").eq("id", clientId).single<Client>();
  if (!client) return { ok: false, error: "Nie znaleziono klientki." };

  const startsAt = warsawLocalToIso(d.date, d.time);
  const { data: row, error } = await supabase
    .from("treatments")
    .insert({
      owner_id: user.id,
      client_id: clientId,
      starts_at: startsAt,
      duration_min: d.durationMin,
      type: d.type,
      status: d.status,
      materials: d.materials || null,
      notes: d.notes || null,
      price: d.price === "" ? null : d.price,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: "Nie udało się zapisać wizyty." };

  let message = "Zapisano.";
  const wantsCalendar = d.addToCalendar === "on" && d.status === "zaplanowana" && new Date(startsAt) > new Date();
  if (wantsCalendar) {
    try {
      const eventId = await createVisitEvent(user.id, {
        treatmentId: row.id,
        clientId,
        clientName: fullName(client),
        phone: client.phone,
        warnings: healthWarnings(client.health).map((w) => (w.details ? `${w.label}: ${w.details}` : w.label)),
        type: d.type,
        startsAt,
        durationMin: d.durationMin,
      });
      if (eventId) {
        await supabase.from("treatments").update({ google_event_id: eventId }).eq("id", row.id);
        message = "Zapisano i dodano do Google Calendar.";
      } else {
        message = "Zapisano. Kalendarz Google nie jest połączony (Ustawienia).";
      }
    } catch {
      message = "Zapisano, ale nie udało się dodać wydarzenia do Google Calendar.";
    }
  }

  revalidatePath(`/klientki/${clientId}`);
  revalidatePath("/");
  return { ok: true, message };
}

/** Zmiana statusu (np. wizyta wykonana / odwołana). Odwołanie usuwa wydarzenie z kalendarza. */
export async function setTreatmentStatus(treatmentId: string, status: (typeof TREATMENT_STATUSES)[number]) {
  const { supabase, user } = await requireUser();
  const { data: t } = await supabase.from("treatments").select("client_id, google_event_id").eq("id", treatmentId).single();
  if (!t) return;
  await supabase.from("treatments").update({ status }).eq("id", treatmentId);
  if (status === "odwołana" && t.google_event_id) {
    try {
      await deleteVisitEvent(user.id, t.google_event_id);
      await supabase.from("treatments").update({ google_event_id: null }).eq("id", treatmentId);
    } catch {
      /* wydarzenie zostanie w kalendarzu – można je usunąć ręcznie */
    }
  }
  revalidatePath(`/klientki/${t.client_id}`);
  revalidatePath("/");
}

/** Edycja materiałów i notatek po zabiegu. */
export async function updateTreatmentDetails(treatmentId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const materials = String(formData.get("materials") ?? "").trim().slice(0, 2000);
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 4000);
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("treatments")
    .update({ materials: materials || null, notes: notes || null })
    .eq("id", treatmentId)
    .select("client_id")
    .single();
  if (error) return { ok: false, error: "Nie udało się zapisać." };
  revalidatePath(`/klientki/${data.client_id}`);
  return { ok: true, message: "Zapisano." };
}

export async function deleteTreatment(treatmentId: string) {
  const { supabase, user } = await requireUser();
  const { data: t } = await supabase.from("treatments").select("client_id, google_event_id").eq("id", treatmentId).single();
  if (!t) return;
  if (t.google_event_id) {
    try {
      await deleteVisitEvent(user.id, t.google_event_id);
    } catch {
      /* ignorujemy */
    }
  }
  await supabase.from("treatments").delete().eq("id", treatmentId);
  revalidatePath(`/klientki/${t.client_id}`);
  revalidatePath("/");
}

/** Ponowna synchronizacja wydarzenia (np. po zmianie wywiadu – nowe ostrzeżenia w opisie). */
export async function syncTreatmentEvent(treatmentId: string) {
  const { supabase, user } = await requireUser();
  if (!(await getConnection(user.id))) return;
  const { data: t } = await supabase.from("treatments").select("*, clients(*)").eq("id", treatmentId).single();
  if (!t || !t.google_event_id) return;
  const client = t.clients as Client;
  await updateVisitEvent(user.id, t.google_event_id, {
    treatmentId,
    clientId: client.id,
    clientName: fullName(client),
    phone: client.phone,
    warnings: healthWarnings(client.health).map((w) => (w.details ? `${w.label}: ${w.details}` : w.label)),
    type: t.type,
    startsAt: t.starts_at,
    durationMin: t.duration_min,
  });
}
