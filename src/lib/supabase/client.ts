"use client";
import { createBrowserClient } from "@supabase/ssr";

/**
 * Klient Supabase w przeglądarce (np. bezpośredni upload zdjęć do Storage).
 * Używa wyłącznie klucza publicznego – dostęp ograniczają polityki RLS.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
