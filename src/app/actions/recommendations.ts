"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { emailConfigured, sendEmail } from "@/lib/email";
import { business } from "@/lib/env";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  templateKey: z.string().min(1).max(50),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(8000),
  email: z.union([z.literal(""), z.string().trim().email("Nieprawidłowy e-mail")]),
  send: z.enum(["email", "zapisz"]),
});

/** Zapisuje zalecenia w karcie i (opcjonalnie) wysyła je e-mailem klientce. */
export async function saveRecommendation(clientId: string, _: unknown, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Błędne dane." };
  const d = parsed.data;
  const { supabase, user } = await requireUser();

  let sentTo: string | null = null;
  if (d.send === "email") {
    if (!d.email) return { ok: false, error: "Klientka nie ma adresu e-mail." };
    if (!emailConfigured()) return { ok: false, error: "Wysyłka e-mail nie jest skonfigurowana – użyj „Otwórz w poczcie”." };
    try {
      await sendEmail({ to: d.email, subject: `${d.title} – ${business.name}`, text: d.content });
      sentTo = d.email;
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Błąd wysyłki." };
    }
  }

  const { error } = await supabase.from("recommendations").insert({
    owner_id: user.id,
    client_id: clientId,
    template_key: d.templateKey,
    title: d.title,
    content: d.content,
    sent_to: sentTo,
    sent_at: sentTo ? new Date().toISOString() : null,
  });
  if (error) return { ok: false, error: "Nie udało się zapisać zaleceń." };
  revalidatePath(`/klientki/${clientId}`);
  return { ok: true, message: sentTo ? `Wysłano na ${sentTo}.` : "Zapisano w karcie." };
}
