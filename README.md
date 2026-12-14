# Karta Klientki – PWA dla stylistki rzęs

Aplikacja webowa (PWA) zastępująca papierową dokumentację: karty klientek, wywiad zdrowotny, zgody RODO i na zabieg z podpisem odręcznym → PDF, historia zabiegów, zdjęcia przed/po z porównaniem, zalecenia pozabiegowe e-mailem, integracja z Google Calendar i publiczny formularz pod jednorazowym linkiem.

**Stos:** Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage, RLS) · Vercel.

- Wdrożenie krok po kroku: [`docs/WDROZENIE.md`](docs/WDROZENIE.md)
- Szablony zgód i zaleceń: [`docs/SZABLONY.md`](docs/SZABLONY.md) (nie są poradą prawną)
- Schemat bazy + RLS: [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
- Dane testowe: [`supabase/seed.sql`](supabase/seed.sql)

## Funkcje

| Obszar | Co robi |
|---|---|
| Pulpit | Wizyty z Google Calendar na 14 dni (z ostrzeżeniami z wywiadu), szybkie dodanie klientki, „Wyślij formularz klientce” |
| Klientki | Lista z wyszukiwarką (imię, nazwisko, telefon, e-mail), oznaczenie przeciwwskazań |
| Karta | Dane, preferencje rzęs, wywiad, wizyty/zabiegi (materiały, notatki, cena), zdjęcia przed/po + suwak porównania, zgody PDF, zalecenia, notatki prywatne, eksport JSON i trwałe usunięcie |
| Formularz publiczny | `/f/<token>` – bez logowania, link jednorazowy ważny 7 dni; dane → wywiad → zgody → podpis palcem; automatycznie tworzy/aktualizuje kartę i PDF |
| Podpis w salonie | `/klientki/<id>/podpis` – ten sam formularz na tablecie stylistki |
| Google Calendar | OAuth 2.0, wydarzenie „Imię Nazwisko – Przedłużanie rzęs” z telefonem i alergiami; odwołanie wizyty usuwa wydarzenie |

## Bezpieczeństwo

- RLS na wszystkich tabelach (`owner_id = auth.uid()`), dodatkowy trigger blokujący przypisanie danych do cudzej klientki.
- Zgody są niemodyfikowalne (brak polityki UPDATE); zapisuje je tylko serwer razem ze snapshotem treści, wersją szablonu, IP i datą.
- Buckety `photos` i `consents` prywatne; pliki wyświetlane przez krótkotrwałe podpisane linki.
- Tokeny Google szyfrowane AES-256-GCM, tabela niedostępna dla przeglądarki.
- Linki formularza: w bazie tylko skrót SHA-256 tokenu, jednorazowe, z datą ważności.
- Zdjęcia zmniejszane w przeglądarce, metadane EXIF (w tym GPS) usuwane przed wysyłką.
- Service worker nie buforuje danych klientek.

## Struktura

```
src/
  app/
    (panel)/            # panel po zalogowaniu: pulpit, klientki, karta, ustawienia
    f/[token]/          # formularz publiczny
    api/                # Google OAuth, eksport danych, PDF zgód
    actions/            # akcje serwerowe (zapis danych)
  components/           # UI (podpis, formularze, galeria, porównanie)
  lib/
    supabase/           # klienci Supabase (serwer, przeglądarka, admin)
    templates/          # szablony zgód i zaleceń
    domain.ts           # wywiad, preferencje, rodzaje zabiegów
    google.ts           # Google Calendar REST
    pdf.ts              # generowanie PDF (pdf-lib + DejaVu Sans)
    crypto.ts           # AES-256-GCM, tokeny
supabase/               # migracja SQL i dane testowe
public/sw.js            # service worker
```

## Model danych

`clients`, `treatments`, `consents`, `photos`, `recommendations`, `notes`, `calendar_tokens` oraz pomocnicza `form_links` (jednorazowe linki do formularza).

## Licencje

Czcionki DejaVu (`assets/fonts`) – licencja w `assets/fonts/DejaVu-LICENSE.txt`.
