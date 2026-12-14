import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt, encrypt } from "@/lib/crypto";
import { env } from "@/lib/env";

/**
 * Integracja z Google Calendar przez REST API (bez ciężkiej biblioteki googleapis).
 * Zakres: calendar.events – odczyt i tworzenie wydarzeń w kalendarzu.
 */
export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "openid",
  "email",
];

export const GOOGLE_REDIRECT_PATH = "/api/google/callback";

export function googleRedirectUri() {
  return `${env.appUrl()}${GOOGLE_REDIRECT_PATH}`;
}

export function googleAuthUrl(state: string) {
  const params = new URLSearchParams({
    client_id: env.google.clientId(),
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline", // potrzebny refresh_token
    prompt: "consent", // wymusza zwrócenie refresh_token przy ponownym łączeniu
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
};

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.google.clientId(),
      client_secret: env.google.clientSecret(),
      ...body,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new GoogleError(`Google OAuth: ${res.status} ${text}`, res.status);
  }
  return res.json();
}

export class GoogleError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

/** Wymiana kodu autoryzacyjnego na tokeny i zapis (zaszyfrowany) w bazie. */
export async function exchangeCodeAndStore(ownerId: string, code: string) {
  const tokens = await tokenRequest({
    code,
    grant_type: "authorization_code",
    redirect_uri: googleRedirectUri(),
  });
  if (!tokens.refresh_token) {
    throw new GoogleError("Google nie zwrócił refresh_token. Usuń dostęp aplikacji w koncie Google i połącz ponownie.");
  }

  let email: string | null = null;
  if (tokens.id_token) {
    // id_token pochodzi bezpośrednio z endpointu Google (TLS) – wystarczy odczyt payloadu.
    try {
      const payload = JSON.parse(Buffer.from(tokens.id_token.split(".")[1], "base64url").toString("utf8"));
      email = payload.email ?? null;
    } catch {
      email = null;
    }
  }

  const admin = createAdminClient();
  const { error } = await admin.from("calendar_tokens").upsert({
    owner_id: ownerId,
    google_email: email,
    refresh_token_enc: encrypt(tokens.refresh_token),
    access_token_enc: encrypt(tokens.access_token),
    access_token_expires_at: new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString(),
    scope: tokens.scope ?? null,
  });
  if (error) throw error;
}

export async function getConnection(ownerId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("calendar_tokens")
    .select("google_email, calendar_id, updated_at")
    .eq("owner_id", ownerId)
    .maybeSingle();
  return data;
}

/** Zwraca ważny access token (odświeża go w razie potrzeby) albo null, gdy brak połączenia. */
async function getAccessToken(ownerId: string): Promise<{ token: string; calendarId: string } | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("calendar_tokens")
    .select("refresh_token_enc, access_token_enc, access_token_expires_at, calendar_id")
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (!data) return null;

  if (data.access_token_enc && data.access_token_expires_at && new Date(data.access_token_expires_at) > new Date()) {
    return { token: decrypt(data.access_token_enc), calendarId: data.calendar_id };
  }

  try {
    const refreshed = await tokenRequest({
      grant_type: "refresh_token",
      refresh_token: decrypt(data.refresh_token_enc),
    });
    await admin
      .from("calendar_tokens")
      .update({
        access_token_enc: encrypt(refreshed.access_token),
        access_token_expires_at: new Date(Date.now() + (refreshed.expires_in - 60) * 1000).toISOString(),
      })
      .eq("owner_id", ownerId);
    return { token: refreshed.access_token, calendarId: data.calendar_id };
  } catch (e) {
    // invalid_grant = użytkowniczka cofnęła dostęp lub token wygasł → usuwamy połączenie.
    if (e instanceof GoogleError && e.message.includes("invalid_grant")) {
      await admin.from("calendar_tokens").delete().eq("owner_id", ownerId);
      return null;
    }
    throw e;
  }
}

async function calendarFetch<T>(ownerId: string, path: string, init?: RequestInit): Promise<T | null> {
  const auth = await getAccessToken(ownerId);
  if (!auth) return null;
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(auth.calendarId)}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (res.status === 204) return {} as T;
  if (!res.ok) throw new GoogleError(`Google Calendar: ${res.status} ${await res.text()}`, res.status);
  return res.json();
}

export type CalendarEvent = {
  id: string;
  summary?: string;
  description?: string;
  htmlLink?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  extendedProperties?: { private?: Record<string, string> };
};

/** Nadchodzące wydarzenia (domyślnie 14 dni). Zwraca null, gdy kalendarz nie jest połączony. */
export async function listUpcomingEvents(ownerId: string, days = 14): Promise<CalendarEvent[] | null> {
  const now = new Date();
  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: new Date(now.getTime() + days * 86400000).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "50",
  });
  const data = await calendarFetch<{ items: CalendarEvent[] }>(ownerId, `/events?${params}`);
  return data ? data.items ?? [] : null;
}

export type VisitEventInput = {
  treatmentId: string;
  clientId: string;
  clientName: string;
  phone?: string | null;
  warnings: string[];
  type: string;
  startsAt: string;
  durationMin: number;
};

function eventBody(v: VisitEventInput) {
  const end = new Date(new Date(v.startsAt).getTime() + v.durationMin * 60000).toISOString();
  const description = [
    `Zabieg: ${v.type}`,
    v.phone ? `Telefon: ${v.phone}` : null,
    v.warnings.length ? `⚠️ Ważne: ${v.warnings.join("; ")}` : null,
    "",
    `Karta klientki: ${env.appUrl()}/klientki/${v.clientId}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  return {
    summary: `${v.clientName} – Przedłużanie rzęs`,
    description,
    start: { dateTime: v.startsAt, timeZone: env.timeZone },
    end: { dateTime: end, timeZone: env.timeZone },
    // Powiązanie wydarzenia z kartą klientki (do wyświetlania na dashboardzie).
    extendedProperties: { private: { clientId: v.clientId, treatmentId: v.treatmentId } },
    reminders: { useDefault: true },
  };
}

export async function createVisitEvent(ownerId: string, v: VisitEventInput): Promise<string | null> {
  const ev = await calendarFetch<CalendarEvent>(ownerId, "/events", { method: "POST", body: JSON.stringify(eventBody(v)) });
  return ev?.id ?? null;
}

export async function updateVisitEvent(ownerId: string, eventId: string, v: VisitEventInput) {
  await calendarFetch(ownerId, `/events/${encodeURIComponent(eventId)}`, { method: "PUT", body: JSON.stringify(eventBody(v)) });
}

export async function deleteVisitEvent(ownerId: string, eventId: string) {
  try {
    await calendarFetch(ownerId, `/events/${encodeURIComponent(eventId)}`, { method: "DELETE" });
  } catch (e) {
    // 404/410 = wydarzenie już usunięte w kalendarzu – ignorujemy.
    if (e instanceof GoogleError && (e.status === 404 || e.status === 410)) return;
    throw e;
  }
}

/** Odłączenie: unieważnia token w Google i usuwa go z bazy. */
export async function disconnect(ownerId: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("calendar_tokens").select("refresh_token_enc").eq("owner_id", ownerId).maybeSingle();
  if (data) {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(decrypt(data.refresh_token_enc))}`, {
        method: "POST",
      });
    } catch {
      // Brak sieci nie może blokować odłączenia.
    }
  }
  await admin.from("calendar_tokens").delete().eq("owner_id", ownerId);
}
