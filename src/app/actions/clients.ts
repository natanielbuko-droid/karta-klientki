"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteVisitEvent } from "@/lib/google";
import { HEALTH_QUESTIONS, PREFERENCE_FIELDS, type Health, type Preferences } from "@/lib/domain";
import type { ActionResult } from "@/lib/types";

/** Szybkie dodanie klientki – tylko imię i nazwisko. */
export async function quickAddClient(_: unknown, formData: FormData): Promise<ActionResult> {
  const parsed = z
    .object({ firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80) })
    .safeParse({ firstName: formData.get("firstName"), lastName: formData.get("lastName") });
  if (!parsed.success) return { ok: false, error: "Podaj imię i nazwisko." };

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("clients")
    .insert({ owner_id: user.id, first_name: parsed.data.firstName, last_name: parsed.data.lastName })
    .select("id")
    .single();
  if (error) return { ok: false, error: "Nie udało się dodać klientki." };
  revalidatePath("/klientki");
  redirect(`/klientki/${data.id}`);
}

const contactSchema = z.object({
  firstName: z.string().trim().min(1, "Podaj imię").max(80),
  lastName: z.string().trim().min(1, "Podaj nazwisko").max(80),
  phone: z.string().trim().max(40),
  email: z.union([z.literal(""), z.string().trim().email("Nieprawidłowy e-mail").max(200)]),
  birthDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
});

export async function updateClientContact(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Błędne dane." };
  const d = parsed.data;
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("clients")
    .update({
      first_name: d.firstName,
      last_name: d.lastName,
      phone: d.phone || null,
      email: d.email || null,
      birth_date: d.birthDate || null,
    })
    .eq("id", clientId);
  if (error) return { ok: false, error: "Nie udało się zapisać." };
  revalidatePath(`/klientki/${clientId}`);
  return { ok: true, message: "Zapisano." };
}

export async function updateHealth(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const health: Health = {};
  for (const q of HEALTH_QUESTIONS) {
    const raw = formData.get(`${q.key}.answer`);
    const answer = raw === "tak" ? true : raw === "nie" ? false : null;
    const details = String(formData.get(`${q.key}.details`) ?? "").trim().slice(0, 500);
    health[q.key] = { answer, details: answer && details ? details : undefined };
  }
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("clients")
    .update({ health, health_updated_at: new Date().toISOString() })
    .eq("id", clientId);
  if (error) return { ok: false, error: "Nie udało się zapisać wywiadu." };
  revalidatePath(`/klientki/${clientId}`);
  return { ok: true, message: "Wywiad zapisany." };
}

export async function updatePreferences(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const prefs: Preferences = {};
  for (const f of PREFERENCE_FIELDS) {
    const v = String(formData.get(f.key) ?? "").trim().slice(0, 100);
    if (v) prefs[f.key] = v;
  }
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 1000);
  if (notes) prefs.notes = notes;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("clients").update({ preferences: prefs }).eq("id", clientId);
  if (error) return { ok: false, error: "Nie udało się zapisać preferencji." };
  revalidatePath(`/klientki/${clientId}`);
  return { ok: true, message: "Preferencje zapisane." };
}

/**
 * Trwałe usunięcie klientki (prawo do bycia zapomnianym, art. 17 RODO):
 * pliki ze Storage, wydarzenia w Google Calendar (planowane wizyty) i wszystkie wiersze (CASCADE).
 */
export async function deleteClient(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "USUŃ") {
    return { ok: false, error: "Wpisz USUŃ, aby potwierdzić." };
  }
  const { supabase, user } = await requireUser();

  // Upewniamy się (RLS), że klientka należy do zalogowanej osoby.
  const { data: client } = await supabase.from("clients").select("id").eq("id", clientId).maybeSingle();
  if (!client) return { ok: false, error: "Nie znaleziono klientki." };

  // Wydarzenia w kalendarzu dla przyszłych wizyt
  const { data: visits } = await supabase
    .from("treatments")
    .select("google_event_id")
    .eq("client_id", clientId)
    .not("google_event_id", "is", null)
    .gte("starts_at", new Date().toISOString());
  for (const v of visits ?? []) {
    try {
      await deleteVisitEvent(user.id, v.google_event_id!);
    } catch {
      // Nie blokujemy usuwania danych z powodu błędu kalendarza.
    }
  }

  // Pliki: zdjęcia i zgody (admin – bucket consents nie ma polityki delete dla wszystkich plików podpisu)
  const admin = createAdminClient();
  for (const bucket of ["photos", "consents"]) {
    const prefix = `${user.id}/${clientId}`;
    const { data: files } = await admin.storage.from(bucket).list(prefix, { limit: 1000 });
    if (files?.length) {
      await admin.storage.from(bucket).remove(files.map((f) => `${prefix}/${f.name}`));
    }
  }

  const { error } = await supabase.from("clients").delete().eq("id", clientId);
  if (error) return { ok: false, error: "Nie udało się usunąć klientki." };
  revalidatePath("/klientki");
  revalidatePath("/");
  redirect("/klientki?usunieto=1");
}
