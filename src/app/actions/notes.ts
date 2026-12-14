"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function addNote(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const content = String(formData.get("content") ?? "").trim();
  if (!content) return { ok: false, error: "Notatka jest pusta." };
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("notes").insert({ owner_id: user.id, client_id: clientId, content: content.slice(0, 4000) });
  if (error) return { ok: false, error: "Nie udało się zapisać notatki." };
  revalidatePath(`/klientki/${clientId}`);
  return { ok: true };
}

export async function deleteNote(noteId: string, clientId: string) {
  const { supabase } = await requireUser();
  await supabase.from("notes").delete().eq("id", noteId);
  revalidatePath(`/klientki/${clientId}`);
}
