-- =====================================================================
-- Uprawnienia ról API do tabel.
-- Nowe projekty Supabase nie nadają już automatycznie uprawnień do
-- nowych tabel rolom anon/authenticated/service_role (Data API).
-- Bez tego zapis z aplikacji kończy się błędem „permission denied”.
-- RLS nadal ogranicza wiersze do właścicielki.
-- =====================================================================

-- Serwer (klucz secret/service_role): pełny dostęp
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Zalogowana kosmetyczka: dostęp do własnych danych (filtrowany przez RLS)
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.clients, public.treatments, public.photos,
  public.recommendations, public.notes, public.form_links
to authenticated;
-- Zgody: tylko odczyt i usunięcie (zapisuje wyłącznie serwer)
grant select, delete on public.consents to authenticated;
-- calendar_tokens: brak uprawnień dla authenticated (tylko serwer)

-- Rola anon (niezalogowani) nie dostaje żadnych uprawnień do tabel.
revoke all on all tables in schema public from anon;
