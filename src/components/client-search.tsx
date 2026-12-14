"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Wyszukiwarka klientek – aktualizuje parametr ?q= z opóźnieniem 250 ms. */
export function ClientSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");

  useEffect(() => {
    const t = setTimeout(() => {
      const q = value.trim();
      if (q === (params.get("q") ?? "")) return;
      router.replace(q ? `/klientki?q=${encodeURIComponent(q)}` : "/klientki");
    }, 250);
    return () => clearTimeout(t);
  }, [value, params, router]);

  return (
    <div className="relative">
      <svg className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-stone-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Szukaj: imię, nazwisko, telefon, e-mail"
        className="input rounded-full pl-11"
        aria-label="Szukaj klientki"
      />
    </div>
  );
}
