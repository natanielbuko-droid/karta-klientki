import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Klient z kluczem service_role – OMIJA RLS.
 * Używany tylko na serwerze w ściśle określonych miejscach:
 *  - formularz publiczny (po weryfikacji jednorazowego tokenu),
 *  - zapis podpisanych zgód i PDF,
 *  - tokeny Google Calendar (tabela bez polityk dla przeglądarki).
 * Zawsze filtruj zapytania po owner_id.
 */
export function createAdminClient() {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
