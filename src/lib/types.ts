import type { Health, Preferences, TreatmentStatus } from "./domain";

/** Typy wierszy tabel Supabase (zgodne z supabase/migrations/0001_init.sql). */

export type Client = {
  id: string;
  owner_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  birth_date: string | null;
  health: Health;
  health_updated_at: string | null;
  preferences: Preferences;
  source: "panel" | "formularz";
  created_at: string;
  updated_at: string;
};

export type Treatment = {
  id: string;
  client_id: string;
  starts_at: string;
  duration_min: number;
  type: string;
  status: TreatmentStatus;
  materials: string | null;
  notes: string | null;
  price: number | null;
  google_event_id: string | null;
  created_at: string;
};

export type Consent = {
  id: string;
  client_id: string;
  template_version: string;
  rodo_accepted: boolean;
  treatment_accepted: boolean;
  photos_accepted: boolean;
  snapshot: Record<string, unknown>;
  signer_name: string;
  signature_path: string;
  pdf_path: string;
  signed_at: string;
  channel: "formularz" | "salon";
};

export type Photo = {
  id: string;
  client_id: string;
  treatment_id: string | null;
  kind: "przed" | "po";
  storage_path: string;
  caption: string | null;
  taken_at: string;
};

export type Recommendation = {
  id: string;
  client_id: string;
  treatment_id: string | null;
  template_key: string;
  title: string;
  content: string;
  sent_to: string | null;
  sent_at: string | null;
  created_at: string;
};

export type Note = {
  id: string;
  client_id: string;
  content: string;
  created_at: string;
};

/** Wynik akcji serwerowej zwracany do formularzy. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string };
