import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { fullName, initials, formatDate } from "@/lib/format";
import { healthWarnings } from "@/lib/domain";
import { ClientSearch } from "@/components/client-search";
import { QuickAddClient } from "@/components/quick-add-client";
import { SendFormLink } from "@/components/send-form-link";
import type { Client } from "@/lib/types";

export const metadata = { title: "Klientki" };
export const dynamic = "force-dynamic";

/** Usuwa znaki specjalne PostgREST z frazy wyszukiwania. */
function sanitize(q: string) {
  return q.replace(/[%,()*\\]/g, " ").trim().slice(0, 60);
}

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; usunieto?: string }> }) {
  const { q = "", usunieto } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("clients")
    .select("id, first_name, last_name, phone, email, health, source, created_at")
    .order("last_name")
    .order("first_name")
    .limit(500);

  const term = sanitize(q);
  if (term) {
    // Każde słowo musi pasować do imienia, nazwiska, telefonu lub e-maila.
    for (const word of term.split(/\s+/)) {
      const like = `%${word}%`;
      query = query.or(`first_name.ilike.${like},last_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
    }
  }
  const { data } = await query;
  const clients = (data ?? []) as Client[];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="h1">Klientki</h1>
        <SendFormLink />
      </header>

      {usunieto && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Dane klientki zostały trwale usunięte.</p>
      )}

      <Suspense>
        <ClientSearch />
      </Suspense>

      <div className="grid gap-6 lg:grid-cols-3">
        <ul className="card divide-y divide-stone-100 p-2 lg:col-span-2">
          {clients.map((c) => {
            const warnings = healthWarnings(c.health).filter((w) => w.risk === "high");
            return (
              <li key={c.id}>
                <Link href={`/klientki/${c.id}`} className="flex items-center gap-4 rounded-xl p-3 hover:bg-accent-50">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-100 text-sm font-medium text-accent-700">
                    {initials(c)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{fullName(c)}</p>
                    <p className="truncate text-sm text-stone-500">
                      {[c.phone, c.email].filter(Boolean).join(" · ") || `dodana ${formatDate(c.created_at)}`}
                    </p>
                  </div>
                  {warnings.length > 0 && (
                    <span className="chip bg-red-50 text-red-700" title={warnings.map((w) => w.label).join(", ")}>
                      ⚠ {warnings[0].label}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
          {clients.length === 0 && (
            <li className="muted p-8 text-center">{term ? "Brak wyników." : "Nie masz jeszcze klientek."}</li>
          )}
        </ul>
        <div>
          <QuickAddClient />
        </div>
      </div>
    </div>
  );
}
