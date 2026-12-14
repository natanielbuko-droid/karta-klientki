"use server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/server";
import { sha256 } from "@/lib/crypto";
import { consentPayloadSchema, saveSignedConsent } from "@/lib/consent-submit";
import type { ActionResult } from "@/lib/types";

/**
 * Formularz publiczny: klientka wysyła dane przez jednorazowy link.
 * Token jest weryfikowany (skrót, ważność, jednorazowość) przed jakimkolwiek zapisem.
 */
export async function submitPublicForm(token: string, payload: unknown): Promise<ActionResult> {
  const parsed = consentPayloadSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Uzupełnij formularz." };

  const admin = createAdminClient();
  const { data: link, error: linkError } = await admin
    .from("form_links")
    .select("id, owner_id, client_id, expires_at, used_at")
    .eq("token_hash", sha256(token))
    .maybeSingle();
  if (linkError) {
    console.error("submitPublicForm – błąd odczytu linku:", linkError.message);
    return { ok: false, error: "Wystąpił błąd serwera. Spróbuj ponownie za chwilę." };
  }
  if (!link || link.used_at || new Date(link.expires_at) < new Date()) {
    return { ok: false, error: "Link wygasł lub został już wykorzystany. Poproś o nowy." };
  }

  // Oznacz link jako użyty atomowo (chroni przed podwójnym wysłaniem).
  const { data: claimed } = await admin
    .from("form_links")
    .update({ used_at: new Date().toISOString() })
    .eq("id", link.id)
    .is("used_at", null)
    .select("id");
  if (!claimed?.length) return { ok: false, error: "Formularz został już wysłany." };

  try {
    const { clientId } = await saveSignedConsent({
      ownerId: link.owner_id,
      payload: parsed.data,
      clientId: link.client_id,
      channel: "formularz",
    });
    await admin.from("form_links").update({ client_id: clientId }).eq("id", link.id);
    return { ok: true };
  } catch (e) {
    console.error("submitPublicForm", e);
    // Przywróć link, żeby klientka mogła spróbować ponownie.
    await admin.from("form_links").update({ used_at: null }).eq("id", link.id);
    return { ok: false, error: "Wystąpił błąd zapisu. Spróbuj ponownie za chwilę." };
  }
}

/** Podpis w salonie: kosmetyczka podaje tablet klientce w trakcie wizyty. */
export async function submitSalonConsent(clientId: string, payload: unknown): Promise<ActionResult> {
  const parsed = consentPayloadSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Uzupełnij formularz." };
  const { supabase, user } = await requireUser();
  const { data: client } = await supabase.from("clients").select("id").eq("id", clientId).maybeSingle();
  if (!client) return { ok: false, error: "Nie znaleziono klientki." };
  try {
    await saveSignedConsent({ ownerId: user.id, payload: parsed.data, clientId, channel: "salon" });
  } catch (e) {
    console.error("submitSalonConsent", e);
    return { ok: false, error: "Wystąpił błąd zapisu zgody." };
  }
  revalidatePath(`/klientki/${clientId}`);
  return { ok: true };
}
