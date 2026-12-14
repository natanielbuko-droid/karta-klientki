# Instrukcja wdrożenia krok po kroku

Czas: ok. 60–90 minut. Potrzebne konta (darmowe plany wystarczą na start): **GitHub**, **Supabase**, **Vercel**, **Google** (Cloud Console), opcjonalnie **Resend** (e-mail).

Nigdzie nie wpisuj haseł do kodu. Klucze trafiają wyłącznie do zmiennych środowiskowych (Vercel / `.env.local`).

---

## 1. Supabase (baza, logowanie, pliki) – region UE

1. Wejdź na https://supabase.com → **New project**.
2. **Region: Central EU (Frankfurt)** – `eu-central-1`. Ustaw silne hasło bazy i zapisz je w menedżerze haseł.
3. Po utworzeniu: **SQL Editor → New query** → wklej całą zawartość `supabase/migrations/0001_init.sql` → **Run**, a potem tak samo `0002_grants.sql` (uprawnienia ról API).
   Tworzy tabele, polityki RLS, prywatne buckety `photos` i `consents` oraz ich polityki.
4. **Authentication → Sign In / Providers**:
   - Email: włączony.
   - **Allow new users to sign up: WYŁĄCZ** (aplikacja ma jedną użytkowniczkę – nikt inny nie może założyć konta).
5. **Authentication → Users → Add user → Create new user**: e-mail i silne hasło kosmetyczki, zaznacz *Auto Confirm User*.
6. **Authentication → URL Configuration**: *Site URL* = adres aplikacji na Vercel (uzupełnisz po kroku 3), np. `https://karta-klientki.vercel.app`.
7. **Project Settings → API Keys**: skopiuj
   - *Project URL* → `NEXT_PUBLIC_SUPABASE_URL`
   - klucz **publishable** (lub legacy *anon*) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - klucz **secret** (lub legacy *service_role*) → `SUPABASE_SERVICE_ROLE_KEY` – **tajny**, tylko na serwerze.
8. (Opcjonalnie, tylko na środowisku testowym) dane przykładowe: SQL Editor → wklej `supabase/seed.sql` → Run.
9. Zalecane: **Authentication → Multi-Factor** – włącz MFA (TOTP) dla konta kosmetyczki. Kopie zapasowe: plan Pro ma codzienne backupy; na planie darmowym rób okresowo eksport (Database → Backups lub `pg_dump`).

## 2. Klucz szyfrowania tokenów Google

W terminalu (macOS/Linux, lub Git Bash na Windows):

```bash
openssl rand -base64 32
```

Wynik → `TOKEN_ENCRYPTION_KEY`. Zapisz go w menedżerze haseł – po zmianie klucza trzeba ponownie połączyć Google Calendar.

## 3. Vercel (hosting)

1. Wrzuć kod do prywatnego repozytorium GitHub.
2. https://vercel.com → **Add New → Project** → wybierz repozytorium → Framework: Next.js (wykryje się sam).
3. **Settings → Functions → Region**: `Frankfurt, Germany (fra1)` – blisko bazy, dane w UE.
4. **Environment Variables** – dodaj wszystkie z `.env.example`:

| Zmienna | Wartość |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | z kroku 1.7 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | z kroku 1.7 |
| `SUPABASE_SERVICE_ROLE_KEY` | z kroku 1.7 (tajny) |
| `APP_URL` | np. `https://karta-klientki.vercel.app` (bez `/` na końcu) |
| `TOKEN_ENCRYPTION_KEY` | z kroku 2 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | z kroku 4 |
| `RESEND_API_KEY`, `EMAIL_FROM` | z kroku 5 (opcjonalnie) |
| `BUSINESS_NAME`, `BUSINESS_OWNER`, `BUSINESS_ADDRESS`, `BUSINESS_NIP`, `BUSINESS_EMAIL`, `BUSINESS_PHONE` | dane salonu do zgód RODO |

5. **Deploy**. Po zmianie zmiennych zawsze: Deployments → ⋯ → **Redeploy**.
6. (Opcjonalnie) własna domena: Settings → Domains. Zaktualizuj wtedy `APP_URL`, Site URL w Supabase i adres przekierowania w Google.

## 4. Google Calendar – OAuth 2.0

1. https://console.cloud.google.com → utwórz projekt, np. „Karta Klientki”.
2. **APIs & Services → Library** → wyszukaj **Google Calendar API** → **Enable**.
3. **Google Auth Platform → Branding** (dawniej *OAuth consent screen*):
   - Typ użytkowników: **External**, nazwa aplikacji, e-mail kontaktowy.
4. **Data Access → Add or remove scopes**: dodaj `.../auth/calendar.events`, `openid`, `email`.
5. **Audience**: dodaj swój adres Google jako *Test user*.
6. **Clients → Create client** → *Web application*:
   - Authorized redirect URI: `https://TWOJ-ADRES/api/google/callback`
   - (lokalnie dodatkowo: `http://localhost:3000/api/google/callback`)
   - Skopiuj **Client ID** i **Client secret** → zmienne w Vercel → Redeploy.
7. W aplikacji: **Ustawienia → Połącz z Google Calendar**.

**Ważne – tryb „Testing”:** gdy aplikacja OAuth ma status *Testing*, Google unieważnia token po ok. 7 dniach i trzeba łączyć kalendarz ponownie. Aby tego uniknąć, w **Audience** kliknij **Publish app** (status *In production*). Do prywatnego użytku przez jedną osobę zwykle nie jest potrzebna weryfikacja – przy łączeniu pojawi się ostrzeżenie „Google nie zweryfikował tej aplikacji” → *Zaawansowane → Przejdź do…*. Zasady Google się zmieniają; jeśli konsola wymaga weryfikacji, zostań w trybie Testing i łącz ponownie co tydzień.

Wydarzenia: tytuł „Imię Nazwisko – Przedłużanie rzęs”, w opisie telefon, ostrzeżenia z wywiadu (np. alergia) i link do karty. Tokeny są szyfrowane AES-256-GCM i zapisane w tabeli `calendar_tokens`, do której przeglądarka nie ma dostępu (brak polityk RLS – czyta ją tylko serwer).

## 5. E-mail z zaleceniami (opcjonalnie) – Resend

1. https://resend.com → konto → **Domains → Add domain** (Twoja domena) → dodaj rekordy DNS u rejestratora → zweryfikuj. Wybierz region UE, jeśli dostępny.
2. **API Keys → Create** → `RESEND_API_KEY`.
3. `EMAIL_FROM`, np. `Studio Rzęs <kontakt@twojadomena.pl>`.

Bez Resend przycisk „Otwórz w poczcie” otworzy gotową wiadomość w aplikacji pocztowej tabletu.

## 6. Instalacja na tablecie (PWA)

- **iPad (Safari):** otwórz adres aplikacji → zaloguj się → **Udostępnij → Do ekranu początkowego**.
- **Android (Chrome):** menu **⋮ → Zainstaluj aplikację**.

Aplikacja uruchamia się na pełnym ekranie jak natywna. Dane klientek nie są zapisywane w pamięci urządzenia (service worker buforuje tylko pliki aplikacji) – bez internetu pojawi się ekran „Brak internetu”.

## 7. Uruchomienie lokalne (dla programisty)

```bash
npm install
cp .env.example .env.local   # uzupełnij wartości
npm run dev                  # http://localhost:3000
```

## 8. Lista kontrolna RODO

- [ ] Projekt Supabase w regionie Frankfurt, funkcje Vercel w `fra1`.
- [ ] Rejestracja nowych kont wyłączona, silne hasło + MFA.
- [ ] Umowy powierzenia (DPA): Supabase, Vercel, Google (Workspace/Calendar), Resend – zaakceptowane w panelach dostawców.
- [ ] Dane salonu w zmiennych `BUSINESS_*` uzupełnione – trafiają do klauzuli informacyjnej.
- [ ] Szablony zgód (`docs/SZABLONY.md`) zweryfikowane przez prawnika.
- [ ] Rejestr czynności przetwarzania prowadzony (wymagany m.in. przy przetwarzaniu danych o zdrowiu).
- [ ] Usuwanie danych: karta klientki → Karta → „Usuń klientkę i wszystkie dane”. Eksport: „Eksportuj dane (JSON)”.
