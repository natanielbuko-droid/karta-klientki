"use server";
import { requireUser } from "@/lib/supabase/server";
import { randomToken, sha256 } from "@/lib/crypto";
import { env } from "@/lib/env";
import type { ActionResult } from "@/lib/types";

/**
 * Generuje jednorazowy link do formularza (ważny 7 dni).
 * W bazie zapisujemy tylko skrót tokenu – link zna wyłącznie kosmetyczka i klientka.
 * clientId: opcjonalnie – formularz zaktualizuje istniejącą kartę zamiast tworzyć nową.
 */
export async function createFormLink(clientId?: string | null): Promise<ActionResult<{ url: string; expiresAt: string }>> {
  const { supabase, user } = await requireUser();
  const token = randomToken();
  const { data, error } = await supabase
    .from("form_links")
    .insert({ owner_id: user.id, token_hash: sha256(token), client_id: clientId ?? null })
    .select("expires_at")
    .single();
  if (error) return { ok: false, error: "Nie udało się wygenerować linku." };
  return { ok: true, data: { url: `${env.appUrl()}/f/${token}`, expiresAt: data.expires_at } };
}
