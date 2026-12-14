import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { business } from "@/lib/env";
import { consentSections } from "@/lib/templates/consents";
import { submitSalonConsent } from "@/app/actions/consents";
import { ConsentFlow } from "@/components/consent-flow";
import { fullName } from "@/lib/format";
import type { Client } from "@/lib/types";

export const metadata = { title: "Podpis zgód" };

/** Podpis w salonie: kosmetyczka podaje tablet klientce. */
export default async function SalonSignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const client = data as Client;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href={`/klientki/${id}?tab=zgody`} className="text-sm text-stone-500 hover:text-accent-700">
        ← Wróć do karty
      </Link>
      <header>
        <p className="font-serif text-lg text-accent-600">{business.name}</p>
        <h1 className="h1">Karta klientki – {fullName(client)}</h1>
        <p className="muted mt-1">Przekaż tablet klientce. Wywiad jest wypełniony aktualnymi danymi – klientka może je poprawić.</p>
      </header>
      <ConsentFlow
        sections={consentSections(business)}
        initial={{
          firstName: client.first_name,
          lastName: client.last_name,
          phone: client.phone,
          email: client.email,
          health: client.health,
        }}
        submit={submitSalonConsent.bind(null, id)}
        doneTitle="Zgody podpisane"
        doneText="PDF został zapisany w karcie klientki. Możesz oddać tablet stylistce."
        doneHref={`/klientki/${id}?tab=zgody`}
        doneLinkText="Wróć do karty"
      />
    </div>
  );
}
