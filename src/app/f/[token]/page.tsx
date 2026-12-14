import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { sha256 } from "@/lib/crypto";
import { business } from "@/lib/env";
import { consentSections } from "@/lib/templates/consents";
import { submitPublicForm } from "@/app/actions/consents";
import { ConsentFlow } from "@/components/consent-flow";
import type { Client } from "@/lib/types";

export const metadata: Metadata = { title: "Karta klientki – formularz", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Formularz publiczny (bez logowania) pod unikalnym, jednorazowym linkiem.
 * Dostęp do danych wyłącznie po stronie serwera, po weryfikacji tokenu.
 */
export default async function PublicFormPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = createAdminClient();
  const { data: link, error } = await admin
    .from("form_links")
    .select("id, owner_id, client_id, expires_at, used_at")
    .eq("token_hash", sha256(token))
    .maybeSingle();
  // Błąd serwera (np. zły klucz service_role) nie może wyglądać jak „link wygasł”.
  if (error) {
    console.error("Formularz publiczny – błąd odczytu linku:", error.message);
    throw new Error("Nie udało się wczytać formularza. Spróbuj ponownie za chwilę.");
  }

  const invalid = !link || link.used_at || new Date(link.expires_at) < new Date();

  // Link dla istniejącej klientki – uzupełniamy znane dane kontaktowe (bez wywiadu, wypełnia go na nowo).
  let initial: Partial<Client> | null = null;
  if (!invalid && link.client_id) {
    const { data } = await admin
      .from("clients")
      .select("first_name, last_name, phone, email")
      .eq("id", link.client_id)
      .eq("owner_id", link.owner_id)
      .maybeSingle();
    initial = data;
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-8 md:py-12">
      <header className="mb-8 text-center">
        <p className="font-serif text-lg tracking-wide text-accent-600">{business.name}</p>
        <h1 className="h1 mt-1">Karta klientki</h1>
        <p className="muted mt-2">Wypełnienie zajmie ok. 3 minuty. Dane są przesyłane w sposób szyfrowany.</p>
      </header>

      {invalid ? (
        <div className="card space-y-3 py-10 text-center">
          <h2 className="h2">Link jest nieaktywny</h2>
          <p className="muted">Formularz został już wysłany albo link wygasł. Poproś stylistkę o nowy link.</p>
        </div>
      ) : (
        <ConsentFlow
          sections={consentSections(business)}
          initial={{
            firstName: initial?.first_name,
            lastName: initial?.last_name,
            phone: initial?.phone,
            email: initial?.email,
          }}
          submit={submitPublicForm.bind(null, token)}
          doneTitle="Dziękuję!"
          doneText="Formularz i zgody zostały zapisane. Do zobaczenia na wizycie!"
        />
      )}
    </main>
  );
}
