"use client";

/** Ekran błędu formularza publicznego (np. chwilowy problem z bazą). */
export default function PublicFormError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16">
      <div className="card space-y-4 py-10 text-center">
        <h1 className="h2">Nie udało się wczytać formularza</h1>
        <p className="muted">Spróbuj ponownie za chwilę. Jeśli problem się powtarza, skontaktuj się ze stylistką.</p>
        <button type="button" onClick={reset} className="btn-primary">
          Spróbuj ponownie
        </button>
      </div>
    </main>
  );
}
