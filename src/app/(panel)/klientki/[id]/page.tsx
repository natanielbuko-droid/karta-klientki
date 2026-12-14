import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getConnection } from "@/lib/google";
import { business, env } from "@/lib/env";
import { emailConfigured } from "@/lib/email";
import { healthWarnings } from "@/lib/domain";
import { formatDate, formatDateTime, fullName, initials } from "@/lib/format";
import { deleteClient, updateClientContact, updateHealth, updatePreferences } from "@/app/actions/clients";
import { addTreatment } from "@/app/actions/treatments";
import { saveRecommendation } from "@/app/actions/recommendations";
import { SendFormLink } from "@/components/send-form-link";
import { ContactForm } from "@/components/card/contact-form";
import { HealthForm } from "@/components/card/health-form";
import { PreferencesForm } from "@/components/card/preferences-form";
import { TreatmentForm } from "@/components/card/treatment-form";
import { TreatmentItem } from "@/components/card/treatment-item";
import { PhotoUploader } from "@/components/card/photo-uploader";
import { PhotoGallery, type GalleryPhoto } from "@/components/card/photo-gallery";
import { NotesPanel } from "@/components/card/notes-panel";
import { RecommendationForm } from "@/components/card/recommendation-form";
import { DangerZone } from "@/components/card/danger-zone";
import type { Client, Consent, Note, Photo, Recommendation, Treatment } from "@/lib/types";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "karta", label: "Karta" },
  { key: "wywiad", label: "Wywiad" },
  { key: "wizyty", label: "Wizyty" },
  { key: "zdjecia", label: "Zdjęcia" },
  { key: "zgody", label: "Zgody" },
  { key: "zalecenia", label: "Zalecenia" },
  { key: "notatki", label: "Notatki" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("clients").select("first_name, last_name").eq("id", id).maybeSingle();
  return { title: data ? fullName(data) : "Klientka" };
}

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const tab: TabKey = (TABS.find((t) => t.key === rawTab)?.key ?? "karta") as TabKey;
  const { supabase, user } = await requireUser();

  const { data: clientRow } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!clientRow) notFound();
  const client = clientRow as Client;

  const [treatmentsRes, consentsRes, photosRes, recsRes, notesRes] = await Promise.all([
    supabase.from("treatments").select("*").eq("client_id", id).order("starts_at", { ascending: false }),
    supabase.from("consents").select("*").eq("client_id", id).order("signed_at", { ascending: false }),
    supabase.from("photos").select("*").eq("client_id", id).order("taken_at", { ascending: false }),
    supabase.from("recommendations").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("notes").select("*").eq("client_id", id).order("created_at", { ascending: false }),
  ]);
  const treatments = (treatmentsRes.data ?? []) as Treatment[];
  const consents = (consentsRes.data ?? []) as Consent[];
  const photos = (photosRes.data ?? []) as Photo[];
  const recs = (recsRes.data ?? []) as Recommendation[];
  const notes = (notesRes.data ?? []) as Note[];

  const warnings = healthWarnings(client.health);
  const lastConsent = consents[0];
  const upcoming = treatments.filter((t) => t.status === "zaplanowana" && new Date(t.starts_at) > new Date()).at(-1);

  return (
    <div className="space-y-6">
      <Link href="/klientki" className="text-sm text-stone-500 hover:text-accent-700">
        ← Klientki
      </Link>

      {/* Nagłówek karty */}
      <header className="flex flex-wrap items-start gap-5">
        <span className="flex size-16 items-center justify-center rounded-full bg-accent-100 font-serif text-2xl text-accent-700">
          {initials(client)}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="h1">{fullName(client)}</h1>
          <p className="muted mt-1 flex flex-wrap gap-x-4">
            {client.phone && <a href={`tel:${client.phone}`} className="hover:text-accent-700">{client.phone}</a>}
            {client.email && <a href={`mailto:${client.email}`} className="hover:text-accent-700">{client.email}</a>}
            <span>w bazie od {formatDate(client.created_at)}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {lastConsent ? (
              <span className="chip bg-emerald-50 text-emerald-700">✓ Zgody podpisane {formatDate(lastConsent.signed_at)}</span>
            ) : (
              <span className="chip bg-amber-50 text-amber-800">Brak podpisanych zgód</span>
            )}
            {upcoming && <span className="chip bg-sky-50 text-sky-700">Następna wizyta: {formatDateTime(upcoming.starts_at)}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <SendFormLink clientId={client.id} phone={client.phone} label="Wyślij formularz" />
          <Link href={`/klientki/${client.id}/podpis`} className="btn-primary">
            Podpis w salonie
          </Link>
        </div>
      </header>

      {/* Ostrzeżenia zdrowotne – zawsze widoczne */}
      {warnings.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-4">
          <p className="mb-2 text-sm font-semibold text-red-800">Uwaga – wywiad zdrowotny</p>
          <ul className="flex flex-wrap gap-2">
            {warnings.map((w) => (
              <li key={w.label} className={`chip ${w.risk === "high" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                {w.label}
                {w.details ? `: ${w.details}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Zakładki */}
      <nav className="-mx-4 overflow-x-auto px-4">
        <ul className="flex min-w-max gap-1 border-b border-stone-200">
          {TABS.map((t) => (
            <li key={t.key}>
              <Link
                href={`/klientki/${client.id}?tab=${t.key}`}
                scroll={false}
                className={`block min-h-11 border-b-2 px-4 py-3 text-sm ${
                  tab === t.key ? "border-accent-600 font-medium text-accent-700" : "border-transparent text-stone-500"
                }`}
              >
                {t.label}
                {t.key === "wizyty" && treatments.length > 0 && <span className="ml-1 text-stone-400">{treatments.length}</span>}
                {t.key === "zdjecia" && photos.length > 0 && <span className="ml-1 text-stone-400">{photos.length}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "karta" && (
        <div className="space-y-6">
          <ContactForm client={client} action={updateClientContact.bind(null, client.id)} />
          <PreferencesForm prefs={client.preferences} action={updatePreferences.bind(null, client.id)} />
          <DangerZone clientId={client.id} deleteAction={deleteClient.bind(null, client.id)} />
        </div>
      )}

      {tab === "wywiad" && (
        <div className="space-y-4">
          <p className="muted">
            {client.health_updated_at
              ? `Ostatnia aktualizacja: ${formatDateTime(client.health_updated_at)}`
              : "Wywiad nie został jeszcze wypełniony – wyślij formularz lub uzupełnij poniżej."}
            {" "}Odpowiedzi „Tak” na pytania oznaczone na czerwono mogą być przeciwwskazaniem do zabiegu.
          </p>
          <HealthForm health={client.health} action={updateHealth.bind(null, client.id)} />
        </div>
      )}

      {tab === "wizyty" && <VisitsTab clientId={client.id} ownerId={user.id} treatments={treatments} />}

      {tab === "zdjecia" && (
        <PhotosTab ownerId={user.id} clientId={client.id} photos={photos} treatments={treatments} />
      )}

      {tab === "zgody" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Link href={`/klientki/${client.id}/podpis`} className="btn-primary">
              Podpisz zgody w salonie (tablet)
            </Link>
            <SendFormLink clientId={client.id} phone={client.phone} label="Wyślij link do podpisu" />
          </div>
          {consents.length === 0 ? (
            <p className="card muted text-center">Brak podpisanych zgód.</p>
          ) : (
            <ul className="space-y-3">
              {consents.map((c) => (
                <li key={c.id} className="card flex flex-wrap items-center gap-4">
                  <div className="flex-1">
                    <p className="font-medium">Wywiad i zgody – {formatDateTime(c.signed_at)}</p>
                    <p className="muted">
                      {c.channel === "salon" ? "Podpis w salonie" : "Formularz online"} · RODO {c.rodo_accepted ? "✓" : "✗"} ·
                      zabieg {c.treatment_accepted ? "✓" : "✗"} · publikacja wizerunku {c.photos_accepted ? "✓" : "✗"} · wersja{" "}
                      {c.template_version}
                    </p>
                  </div>
                  <a href={`/api/consents/${c.id}/pdf`} target="_blank" rel="noreferrer" className="btn-secondary">
                    Otwórz PDF
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "zalecenia" && (
        <div className="space-y-6">
          <RecommendationForm
            action={saveRecommendation.bind(null, client.id)}
            email={client.email}
            emailEnabled={emailConfigured()}
            businessName={business.name}
          />
          {recs.length > 0 && (
            <section className="space-y-3">
              <h2 className="h2 text-xl">Historia</h2>
              <ul className="space-y-3">
                {recs.map((r) => (
                  <li key={r.id} className="card">
                    <details>
                      <summary className="cursor-pointer">
                        <span className="font-medium">{r.title}</span>{" "}
                        <span className="muted">
                          · {formatDateTime(r.created_at)}
                          {r.sent_to ? ` · wysłano na ${r.sent_to}` : " · zapisano"}
                        </span>
                      </summary>
                      <p className="mt-3 text-sm whitespace-pre-wrap text-stone-600">{r.content}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {tab === "notatki" && <NotesPanel clientId={client.id} notes={notes} />}
    </div>
  );
}

async function VisitsTab({ clientId, ownerId, treatments }: { clientId: string; ownerId: string; treatments: Treatment[] }) {
  const connected = env.google.configured() ? Boolean(await getConnection(ownerId)) : false;
  return (
    <div className="space-y-6">
      <TreatmentForm action={addTreatment.bind(null, clientId)} calendarConnected={connected} />
      {treatments.length === 0 ? (
        <p className="card muted text-center">Brak wizyt.</p>
      ) : (
        <ul className="space-y-3">
          {treatments.map((t) => (
            <TreatmentItem key={t.id} t={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

async function PhotosTab({
  ownerId,
  clientId,
  photos,
  treatments,
}: {
  ownerId: string;
  clientId: string;
  photos: Photo[];
  treatments: Treatment[];
}) {
  const { supabase } = await requireUser();
  // Podpisane linki ważne 1 godzinę – bucket jest prywatny.
  const { data: signed } = photos.length
    ? await supabase.storage.from("photos").createSignedUrls(photos.map((p) => p.storage_path), 3600)
    : { data: [] };
  const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const labelById = new Map(treatments.map((t) => [t.id, `${formatDate(t.starts_at)} – ${t.type}`]));

  const gallery: GalleryPhoto[] = photos
    .filter((p) => urlByPath.get(p.storage_path))
    .map((p) => ({
      id: p.id,
      kind: p.kind,
      url: urlByPath.get(p.storage_path)!,
      taken_at: p.taken_at,
      treatment_id: p.treatment_id,
      treatmentLabel: p.treatment_id ? labelById.get(p.treatment_id) : undefined,
    }));

  return (
    <div className="space-y-6">
      <PhotoUploader
        ownerId={ownerId}
        clientId={clientId}
        treatments={treatments
          .filter((t) => t.status !== "odwołana")
          .map((t) => ({ id: t.id, label: labelById.get(t.id)! }))}
      />
      <PhotoGallery photos={gallery} />
    </div>
  );
}
