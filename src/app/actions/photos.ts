"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

/**
 * Plik zdjęcia jest wysyłany bezpośrednio z przeglądarki do prywatnego
 * bucketa (polityki Storage). Ta akcja zapisuje tylko metadane.
 */
export async function registerPhoto(input: {
  clientId: string;
  storagePath: string;
  kind: "przed" | "po";
  treatmentId?: string | null;
  caption?: string;
}): Promise<ActionResult> {
  const parsed = z
    .object({
      clientId: z.string().uuid(),
      storagePath: z.string().min(1).max(300),
      kind: z.enum(["przed", "po"]),
      treatmentId: z.string().uuid().nullable().optional(),
      caption: z.string().max(300).optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Błędne dane zdjęcia." };
  const { supabase, user } = await requireUser();
  // Ścieżka musi leżeć w folderze tej klientki i tej użytkowniczki.
  if (!parsed.data.storagePath.startsWith(`${user.id}/${parsed.data.clientId}/`)) {
    return { ok: false, error: "Nieprawidłowa ścieżka pliku." };
  }
  const { error } = await supabase.from("photos").insert({
    owner_id: user.id,
    client_id: parsed.data.clientId,
    storage_path: parsed.data.storagePath,
    kind: parsed.data.kind,
    treatment_id: parsed.data.treatmentId || null,
    caption: parsed.data.caption || null,
  });
  if (error) return { ok: false, error: "Nie udało się zapisać zdjęcia." };
  revalidatePath(`/klientki/${parsed.data.clientId}`);
  return { ok: true };
}

export async function deletePhoto(photoId: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("photos").select("client_id, storage_path").eq("id", photoId).single();
  if (!data) return;
  await supabase.storage.from("photos").remove([data.storage_path]);
  await supabase.from("photos").delete().eq("id", photoId);
  revalidatePath(`/klientki/${data.client_id}`);
}
