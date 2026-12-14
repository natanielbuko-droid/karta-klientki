import { requireUser } from "@/lib/supabase/server";
import { getConnection } from "@/lib/google";
import { business, env } from "@/lib/env";
import { emailConfigured } from "@/lib/email";
import { formatDateTime } from "@/lib/format";
import { signOut } from "@/app/actions/auth";
import { disconnectGoogle } from "@/app/actions/google";
import { SubmitButton } from "@/components/form-bits";

export const metadata = { title: "Ustawienia" };
export const dynamic = "force-dynamic";

const GOOGLE_MESSAGES: Record<string, { text: string; ok: boolean }> = {
  polaczono: { text: "Google Calendar połączony.", ok: true },
  anulowano: { text: "Łączenie anulowane.", ok: false },
  "blad-stanu": { text: "Sesja łączenia wygasła – spróbuj ponownie.", ok: false },
  blad: { text: "Nie udało się połączyć z Google. Sprawdź konfigurację OAuth.", ok: false },
  "brak-konfiguracji": { text: "Brak GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET w zmiennych środowiskowych.", ok: false },
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { google } = await searchParams;
  const { user } = await requireUser();
  const connection = env.google.configured() ? await getConnection(user.id) : null;
  const msg = google ? GOOGLE_MESSAGES[google] : null;

  return (
    <div className="space-y-6">
      <h1 className="h1">Ustawienia</h1>

      <section className="card space-y-4">
        <h2 className="h2 text-xl">Google Calendar</h2>
        {msg && (
          <p className={`rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{msg.text}</p>
        )}
        {connection ? (
          <>
            <p>
              Połączono z kontem <strong>{connection.google_email ?? "Google"}</strong> (kalendarz: {connection.calendar_id}).
            </p>
            <p className="muted">Ostatnia aktualizacja tokenu: {formatDateTime(connection.updated_at)}</p>
            <form action={disconnectGoogle}>
              <SubmitButton className="btn-danger" pendingText="Odłączanie…">
                Odłącz kalendarz
              </SubmitButton>
            </form>
          </>
        ) : (
          <>
            <p className="muted">
              Po połączeniu wizyty dodawane w kartach klientek automatycznie trafią do kalendarza, a pulpit pokaże nadchodzące
              wydarzenia.
            </p>
            <a href="/api/google/connect" className="btn-primary">
              Połącz z Google Calendar
            </a>
          </>
        )}
      </section>

      <section className="card space-y-2">
        <h2 className="h2 text-xl">E-mail do klientek</h2>
        <p className="muted">
          {emailConfigured()
            ? `Wysyłka aktywna (nadawca: ${env.resend.from}).`
            : "Wysyłka automatyczna nieaktywna – zalecenia otworzą się w Twojej aplikacji pocztowej. Aby włączyć, ustaw RESEND_API_KEY i EMAIL_FROM."}
        </p>
      </section>

      <section className="card space-y-2">
        <h2 className="h2 text-xl">Dane salonu w zgodach</h2>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
          <dt className="text-stone-500">Nazwa</dt>
          <dd>{business.name}</dd>
          <dt className="text-stone-500">Właścicielka</dt>
          <dd>{business.owner || "—"}</dd>
          <dt className="text-stone-500">Adres</dt>
          <dd>{business.address || "—"}</dd>
          <dt className="text-stone-500">NIP</dt>
          <dd>{business.nip || "—"}</dd>
          <dt className="text-stone-500">Kontakt</dt>
          <dd>{[business.email, business.phone].filter(Boolean).join(" · ") || "—"}</dd>
        </dl>
        <p className="muted">Zmiana: zmienne BUSINESS_* w panelu Vercel → Settings → Environment Variables, potem Redeploy.</p>
      </section>

      <section className="card space-y-2">
        <h2 className="h2 text-xl">Aplikacja na tablecie</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-stone-600">
          <li>iPad (Safari): przycisk Udostępnij → „Do ekranu początkowego”.</li>
          <li>Android (Chrome): menu ⋮ → „Zainstaluj aplikację” / „Dodaj do ekranu głównego”.</li>
        </ul>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4">
        <p className="muted">Zalogowano jako {user.email}</p>
        <form action={signOut}>
          <SubmitButton className="btn-secondary" pendingText="Wylogowywanie…">
            Wyloguj
          </SubmitButton>
        </form>
      </section>
    </div>
  );
}
