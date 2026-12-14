import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="h1">Nie znaleziono</h1>
      <p className="muted">Strona nie istnieje albo została usunięta.</p>
      <Link href="/" className="btn-primary">Wróć na pulpit</Link>
    </main>
  );
}
