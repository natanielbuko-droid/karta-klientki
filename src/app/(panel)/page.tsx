import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getConnection, listUpcomingEvents, type CalendarEvent } from "@/lib/google";
import { env } from "@/lib/env";
import { formatTime, formatWeekday, fullName, initials } from "@/lib/format";
import { healthWarnings } from "@/lib/domain";
import { QuickAddClient } from "@/components/quick-add-client";
import { SendFormLink } from "@/components/send-form-link";
import type { Client, Treatment } from "@/lib/types";

export const metadata = { title: "Pulpit" };
export const dynamic = "force-dynamic";

type Visit = {
  key: string;
  start: string;
  title: string;
  clientId?: string;
  warnings: string[];
  source: "google" | "aplikacja";
  href?: string;
};

/** Grupuje wizyty według dnia (czas warszawski). */
function groupByDay(visits: Visit[]) {
  const groups = new Map<string, Visit[]>();
  for (const v of visits) {
    const day = formatWeekday(v.start);
    groups.set(day, [...(groups.get(day) ?? []), v]);
  }
  return [...groups.entries()];
}

export default async function DashboardPage() {
  const { supabase, user } = await requireUser();

  const [{ data: planned }, { data: recent }, { count }, connection] = await Promise.all([
    supabase
      .from("treatments")
      .select("*, clients(id, first_name, last_name, health)")
      .eq("status", "zaplanowana")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(30),
    supabase.from("clients").select("*").order("created_at", { ascending: false }).limit(5),
    supabase.from("clients").select("id", { count: "exact", head: true }),
    env.google.configured() ? getConnection(user.id) : Promise.resolve(null),
  ]);

  // Wizyty z Google Calendar (jeśli połączony) + zaplanowane w aplikacji bez wydarzenia w kalendarzu.
  let events: CalendarEvent[] | null = null;
  let calendarError = false;
  if (connection) {
    try {
      events = await listUpcomingEvents(user.id, 14);
    } catch {
      calendarError = true;
    }
  }

  const plannedRows = (planned ?? []) as (Treatment & { clients: Pick<Client, "id" | "first_name" | "last_name" | "health"> })[];
  const byEventId = new Map(plannedRows.filter((t) => t.google_event_id).map((t) => [t.google_event_id!, t]));

  const visits: Visit[] = [];
  for (const e of events ?? []) {
    const start = e.start.dateTime ?? e.start.date;
    if (!start) continue;
    const linked = byEventId.get(e.id);
    const clientId = e.extendedProperties?.private?.clientId ?? linked?.client_id;
    visits.push({
      key: `g-${e.id}`,
      start,
      title: e.summary ?? "(bez tytułu)",
      clientId,
      warnings: linked ? healthWarnings(linked.clients.health).filter((w) => w.risk === "high").map((w) => w.label) : [],
      source: "google",
      href: e.htmlLink,
    });
  }
  for (const t of plannedRows) {
    if (events && t.google_event_id && events.some((e) => e.id === t.google_event_id)) continue;
    if (new Date(t.starts_at).getTime() > Date.now() + 14 * 86400000 && events) continue;
    visits.push({
      key: `t-${t.id}`,
      start: t.starts_at,
      title: `${fullName(t.clients)} – ${t.type}`,
      clientId: t.client_id,
      warnings: healthWarnings(t.clients.health).filter((w) => w.risk === "high").map((w) => w.label),
      source: "aplikacja",
    });
  }
  visits.sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="muted capitalize">{formatWeekday(new Date())}</p>
          <h1 className="h1">Dzień dobry</h1>
        </div>
        <SendFormLink className="btn-primary" />
      </header>

      <div className="grid gap-6 md:grid-cols-5">
        <section className="card md:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="h2 text-xl">Nadchodzące wizyty</h2>
            <span className="muted">14 dni</span>
          </div>

          {!connection && env.google.configured() && (
            <p className="mb-4 rounded-xl bg-accent-50 p-3 text-sm text-accent-700">
              Połącz Google Calendar w <Link href="/ustawienia" className="underline">Ustawieniach</Link>, aby widzieć tu
              wszystkie wizyty z kalendarza.
            </p>
          )}
          {calendarError && (
            <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              Nie udało się pobrać wydarzeń z Google Calendar. Pokazuję wizyty zapisane w aplikacji.
            </p>
          )}

          {visits.length === 0 ? (
            <p className="muted py-8 text-center">Brak zaplanowanych wizyt.</p>
          ) : (
            <div className="space-y-5">
              {groupByDay(visits).map(([day, items]) => (
                <div key={day}>
                  <h3 className="mb-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">{day}</h3>
                  <ul className="divide-y divide-stone-100">
                    {items.map((v) => {
                      const inner = (
                        <div className="flex items-center gap-4 py-3">
                          <span className="w-14 shrink-0 font-serif text-lg text-accent-700">
                            {v.start.length > 10 ? formatTime(v.start) : "cały dzień"}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{v.title}</p>
                            {v.warnings.length > 0 && (
                              <p className="truncate text-xs text-red-700">⚠ {v.warnings.join(", ")}</p>
                            )}
                          </div>
                          {v.source === "aplikacja" && connection && (
                            <span className="chip bg-stone-100 text-stone-500" title="Wizyta nie jest w Google Calendar">
                              tylko w aplikacji
                            </span>
                          )}
                        </div>
                      );
                      return (
                        <li key={v.key}>
                          {v.clientId ? (
                            <Link href={`/klientki/${v.clientId}`} className="block rounded-lg hover:bg-accent-50/60">
                              {inner}
                            </Link>
                          ) : (
                            inner
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6 md:col-span-2">
          <QuickAddClient />

          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="h2 text-xl">Ostatnio dodane</h2>
              <Link href="/klientki" className="text-sm text-accent-700 hover:underline">
                Wszystkie ({count ?? 0})
              </Link>
            </div>
            <ul className="space-y-1">
              {((recent ?? []) as Client[]).map((c) => (
                <li key={c.id}>
                  <Link href={`/klientki/${c.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-accent-50">
                    <span className="flex size-9 items-center justify-center rounded-full bg-accent-100 text-xs font-medium text-accent-700">
                      {initials(c)}
                    </span>
                    <span className="flex-1 truncate">{fullName(c)}</span>
                    {c.source === "formularz" && <span className="chip bg-accent-100 text-accent-700">formularz</span>}
                  </Link>
                </li>
              ))}
              {!recent?.length && <li className="muted">Brak klientek.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
