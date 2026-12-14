import "server-only";
import { z } from "zod";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { business } from "@/lib/env";
import { HEALTH_QUESTIONS, type Health } from "@/lib/domain";
import { CONSENT_TEMPLATE_VERSION, consentSections } from "@/lib/templates/consents";
import { generateConsentPdf } from "@/lib/pdf";

/**
 * Wspólna logika zapisu podpisanych zgód – dla formularza publicznego
 * (klientka na własnym telefonie) i podpisu w salonie (tablet kosmetyczki).
 * Wykonywana na serwerze kluczem service_role, zawsze z jawnie podanym ownerId.
 */

const healthSchema = z.record(
  z.string(),
  z.object({ answer: z.boolean().nullable(), details: z.string().max(500).optional() }),
);

export const consentPayloadSchema = z.object({
  firstName: z.string().trim().min(1, "Podaj imię").max(80),
  lastName: z.string().trim().min(1, "Podaj nazwisko").max(80),
  phone: z.string().trim().min(6, "Podaj numer telefonu").max(40),
  email: z.union([z.literal(""), z.string().trim().email("Nieprawidłowy e-mail").max(200)]),
  health: healthSchema,
  accepted: z.object({
    rodo_info: z.literal(true, { message: "Zapoznaj się z informacją RODO" }),
    health_data: z.literal(true, { message: "Zgoda na przetwarzanie danych o zdrowiu jest wymagana" }),
    treatment: z.literal(true, { message: "Zgoda na zabieg jest wymagana" }),
    photos: z.boolean(),
  }),
  // PNG w data URL; limit ~1,5 MB
  signature: z
    .string()
    .startsWith("data:image/png;base64,", "Brak podpisu")
    .max(2_000_000, "Podpis jest zbyt duży"),
});

export type ConsentPayload = z.infer<typeof consentPayloadSchema>;

/** Zostawia tylko znane pytania wywiadu (odrzuca nadmiarowe klucze). */
function sanitizeHealth(h: Health): Health {
  const out: Health = {};
  for (const q of HEALTH_QUESTIONS) {
    const a = h[q.key];
    if (!a) continue;
    out[q.key] = { answer: a.answer, details: a.answer ? a.details?.trim() || undefined : undefined };
  }
  return out;
}

export async function saveSignedConsent(opts: {
  ownerId: string;
  payload: ConsentPayload;
  /** Istniejąca klientka (aktualizacja) albo null (nowa karta). */
  clientId: string | null;
  channel: "formularz" | "salon";
}) {
  const { ownerId, payload, channel } = opts;
  const admin = createAdminClient();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = h.get("user-agent")?.slice(0, 300) ?? null;
  const health = sanitizeHealth(payload.health);
  const now = new Date();

  // 1. Klientka: utwórz lub zaktualizuj dane i wywiad
  let clientId = opts.clientId;
  const clientRow = {
    owner_id: ownerId,
    first_name: payload.firstName,
    last_name: payload.lastName,
    phone: payload.phone,
    email: payload.email || null,
    health,
    health_updated_at: now.toISOString(),
  };
  if (clientId) {
    const { error } = await admin.from("clients").update(clientRow).eq("id", clientId).eq("owner_id", ownerId);
    if (error) throw error;
  } else {
    const { data, error } = await admin
      .from("clients")
      .insert({ ...clientRow, source: channel === "formularz" ? "formularz" : "panel" })
      .select("id")
      .single();
    if (error) throw error;
    clientId = data.id as string;
  }

  // 2. PDF z treścią zgód, wywiadem i podpisem
  const sections = consentSections(business);
  const signaturePng = Buffer.from(payload.signature.split(",")[1], "base64");
  const pdf = await generateConsentPdf({
    business,
    templateVersion: CONSENT_TEMPLATE_VERSION,
    client: payload,
    health,
    sections,
    accepted: payload.accepted,
    signaturePng,
    signedAt: now,
    signerIp: ip,
    channel,
  });

  // 3. Pliki do prywatnego bucketa: <owner>/<client>/<znacznik czasu>.*
  const base = `${ownerId}/${clientId}/${now.toISOString().replace(/[:.]/g, "-")}`;
  const sigPath = `${base}-podpis.png`;
  const pdfPath = `${base}-zgody.pdf`;
  const up1 = await admin.storage.from("consents").upload(sigPath, signaturePng, { contentType: "image/png" });
  if (up1.error) throw up1.error;
  const up2 = await admin.storage.from("consents").upload(pdfPath, pdf, { contentType: "application/pdf" });
  if (up2.error) throw up2.error;

  // 4. Wiersz zgody ze snapshotem treści (dowód, co zostało podpisane)
  const { error: consentError } = await admin.from("consents").insert({
    owner_id: ownerId,
    client_id: clientId,
    template_version: CONSENT_TEMPLATE_VERSION,
    rodo_accepted: payload.accepted.rodo_info && payload.accepted.health_data,
    treatment_accepted: payload.accepted.treatment,
    photos_accepted: payload.accepted.photos,
    snapshot: { sections, accepted: payload.accepted, health, business },
    signer_name: `${payload.firstName} ${payload.lastName}`,
    signature_path: sigPath,
    pdf_path: pdfPath,
    signed_at: now.toISOString(),
    signer_ip: ip,
    user_agent: userAgent,
    channel,
  });
  if (consentError) throw consentError;

  return { clientId };
}
