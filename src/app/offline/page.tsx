import Link from "next/link";

export const metadata = { title: "Brak połączenia" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="h1">Brak internetu</h1>
      <p className="muted">
        Karty klientek są przechowywane bezpiecznie w chmurze i nie są zapisywane na urządzeniu. Połącz się z siecią i
        spróbuj ponownie.
      </p>
      <Link href="/" className="btn-primary">
        Spróbuj ponownie
      </Link>
    </main>
  );
}
