import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

/**
 * Klient Supabase dla Server Components, Server Actions i Route Handlers.
 * Działa w kontekście zalogowanej kosmetyczki – wszystkie zapytania
 * podlegają politykom RLS.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Wywołanie z Server Component – ciasteczka odświeża middleware.
        }
      },
    },
  });
}

/** Zwraca zalogowaną użytkowniczkę albo null. */
export async function getUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/** Jak getUser(), ale rzuca błąd, gdy brak sesji (do użycia w akcjach). */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesja wygasła. Zaloguj się ponownie.");
  return { supabase, user: data.user };
}
