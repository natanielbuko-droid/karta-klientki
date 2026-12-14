-- =====================================================================
-- Karta Klientki – schemat bazy danych (Supabase / PostgreSQL)
-- =====================================================================
-- Model: jedna kosmetyczka = jeden użytkownik Supabase Auth.
-- Każdy wiersz ma kolumnę owner_id (= auth.uid()), a RLS pozwala
-- właścicielce widzieć i zmieniać wyłącznie własne dane.
-- Formularz publiczny NIE ma dostępu do bazy przez klucz anon –
-- zapisuje dane serwer (klucz service_role) po weryfikacji tokenu.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Funkcja pomocnicza: automatyczna aktualizacja updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- clients – karta klientki
-- ---------------------------------------------------------------------
create table public.clients (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  first_name    text not null check (char_length(first_name) between 1 and 80),
  last_name     text not null check (char_length(last_name) between 1 and 80),
  phone         text check (char_length(phone) <= 40),
  email         text check (char_length(email) <= 200),
  birth_date    date,
  -- Wywiad zdrowotny: { "<klucz>": { "answer": bool, "details": text } }
  health        jsonb not null default '{}'::jsonb,
  health_updated_at timestamptz,
  -- Preferencje rzęs: { length, curl, thickness, style, color, method, notes }
  preferences   jsonb not null default '{}'::jsonb,
  source        text not null default 'panel' check (source in ('panel', 'formularz')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index clients_owner_idx on public.clients (owner_id);
create index clients_name_idx  on public.clients (owner_id, last_name, first_name);
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- treatments – wizyty i zabiegi (planowane i wykonane)
-- ---------------------------------------------------------------------
create table public.treatments (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id        uuid not null references public.clients (id) on delete cascade,
  starts_at        timestamptz not null,
  duration_min     integer not null default 120 check (duration_min between 5 and 600),
  type             text not null check (char_length(type) between 1 and 120),
  status           text not null default 'zaplanowana' check (status in ('zaplanowana', 'wykonana', 'odwołana')),
  materials        text check (char_length(materials) <= 2000),
  notes            text check (char_length(notes) <= 4000),
  price            numeric(10, 2) check (price >= 0),
  google_event_id  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index treatments_client_idx on public.treatments (client_id, starts_at desc);
create index treatments_owner_starts_idx on public.treatments (owner_id, starts_at);
create trigger treatments_updated_at before update on public.treatments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- consents – podpisane zgody (RODO + zgoda na zabieg) z PDF
-- ---------------------------------------------------------------------
create table public.consents (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id           uuid not null references public.clients (id) on delete cascade,
  template_version    text not null,
  rodo_accepted       boolean not null,
  treatment_accepted  boolean not null,
  photos_accepted     boolean not null default false,  -- zgoda na wykorzystanie wizerunku (opcjonalna)
  -- Pełna treść zaakceptowanych zgód i wywiadu w chwili podpisu (dowód)
  snapshot            jsonb not null,
  signer_name         text not null,
  signature_path      text not null,   -- PNG w buckecie "consents"
  pdf_path            text not null,   -- PDF w buckecie "consents"
  signed_at           timestamptz not null default now(),
  signer_ip           text,
  user_agent          text,
  channel             text not null default 'formularz' check (channel in ('formularz', 'salon')),
  created_at          timestamptz not null default now()
);

create index consents_client_idx on public.consents (client_id, signed_at desc);

-- ---------------------------------------------------------------------
-- photos – zdjęcia przed/po (pliki w prywatnym buckecie "photos")
-- ---------------------------------------------------------------------
create table public.photos (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id     uuid not null references public.clients (id) on delete cascade,
  treatment_id  uuid references public.treatments (id) on delete set null,
  kind          text not null check (kind in ('przed', 'po')),
  storage_path  text not null,
  caption       text check (char_length(caption) <= 300),
  taken_at      timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index photos_client_idx on public.photos (client_id, taken_at desc);

-- ---------------------------------------------------------------------
-- recommendations – zalecenia pozabiegowe przekazane klientce
-- ---------------------------------------------------------------------
create table public.recommendations (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id     uuid not null references public.clients (id) on delete cascade,
  treatment_id  uuid references public.treatments (id) on delete set null,
  template_key  text not null,
  title         text not null,
  content       text not null,
  sent_to       text,
  sent_at       timestamptz,
  created_at    timestamptz not null default now()
);

create index recommendations_client_idx on public.recommendations (client_id, created_at desc);

-- ---------------------------------------------------------------------
-- notes – prywatne notatki kosmetyczki (klientka ich nie widzi)
-- ---------------------------------------------------------------------
create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id   uuid not null references public.clients (id) on delete cascade,
  content     text not null check (char_length(content) between 1 and 4000),
  created_at  timestamptz not null default now()
);

create index notes_client_idx on public.notes (client_id, created_at desc);

-- ---------------------------------------------------------------------
-- calendar_tokens – tokeny Google (zaszyfrowane AES-256-GCM po stronie
-- serwera). Brak polityk RLS dla roli authenticated = dostęp wyłącznie
-- przez service_role na serwerze. Przeglądarka nigdy ich nie widzi.
-- ---------------------------------------------------------------------
create table public.calendar_tokens (
  owner_id                 uuid primary key references auth.users (id) on delete cascade,
  google_email             text,
  calendar_id              text not null default 'primary',
  refresh_token_enc        text not null,
  access_token_enc         text,
  access_token_expires_at  timestamptz,
  scope                    text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create trigger calendar_tokens_updated_at before update on public.calendar_tokens
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- form_links – jednorazowe linki do formularza publicznego.
-- W bazie przechowujemy tylko skrót SHA-256 tokenu (sam token jest w linku).
-- ---------------------------------------------------------------------
create table public.form_links (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  token_hash   text not null unique,
  client_id    uuid references public.clients (id) on delete cascade, -- opcjonalnie: istniejąca klientka
  label        text,
  expires_at   timestamptz not null default (now() + interval '7 days'),
  used_at      timestamptz,
  created_at   timestamptz not null default now()
);

create index form_links_owner_idx on public.form_links (owner_id, created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.clients          enable row level security;
alter table public.treatments       enable row level security;
alter table public.consents         enable row level security;
alter table public.photos           enable row level security;
alter table public.recommendations  enable row level security;
alter table public.notes            enable row level security;
alter table public.calendar_tokens  enable row level security;
alter table public.form_links       enable row level security;

-- Wymuś RLS także dla właściciela tabel (dodatkowe zabezpieczenie)
alter table public.clients          force row level security;
alter table public.treatments       force row level security;
alter table public.consents         force row level security;
alter table public.photos           force row level security;
alter table public.recommendations  force row level security;
alter table public.notes            force row level security;
alter table public.calendar_tokens  force row level security;
alter table public.form_links       force row level security;

-- Pełny dostęp właścicielki do własnych danych (tylko zalogowana rola).
-- (select auth.uid()) – zalecany przez Supabase wzorzec wydajnościowy.
do $$
declare
  t text;
begin
  foreach t in array array['clients', 'treatments', 'photos', 'recommendations', 'notes', 'form_links']
  loop
    execute format('create policy "%1$s_owner_select" on public.%1$I for select to authenticated using (owner_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_owner_insert" on public.%1$I for insert to authenticated with check (owner_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_owner_update" on public.%1$I for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_owner_delete" on public.%1$I for delete to authenticated using (owner_id = (select auth.uid()))', t);
  end loop;
end;
$$;

-- Zgody są dowodem – po podpisaniu nie można ich edytować.
-- Właścicielka może je czytać i usuwać (prawo do usunięcia danych).
create policy "consents_owner_select" on public.consents
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "consents_owner_delete" on public.consents
  for delete to authenticated using (owner_id = (select auth.uid()));
-- INSERT zgód wykonuje wyłącznie serwer (service_role), który generuje PDF.

-- Spójność: wiersze podrzędne muszą wskazywać klientkę tej samej właścicielki.
create or replace function public.ensure_same_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.clients c
    where c.id = new.client_id and c.owner_id = new.owner_id
  ) then
    raise exception 'Klientka nie należy do tego konta';
  end if;
  return new;
end;
$$;

create trigger treatments_same_owner      before insert or update on public.treatments      for each row execute function public.ensure_same_owner();
create trigger consents_same_owner        before insert or update on public.consents        for each row execute function public.ensure_same_owner();
create trigger photos_same_owner          before insert or update on public.photos          for each row execute function public.ensure_same_owner();
create trigger recommendations_same_owner before insert or update on public.recommendations for each row execute function public.ensure_same_owner();
create trigger notes_same_owner           before insert or update on public.notes           for each row execute function public.ensure_same_owner();

-- =====================================================================
-- Storage: prywatne buckety. Struktura ścieżek: <owner_id>/<client_id>/<plik>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('photos',   'photos',   false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('consents', 'consents', false, 10485760, array['application/pdf', 'image/png'])
on conflict (id) do update set public = false;

-- Zdjęcia: właścicielka zarządza plikami we własnym folderze.
create policy "photos_owner_select" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos_owner_update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Zgody: właścicielka może czytać i usuwać; zapis tylko przez serwer.
create policy "consents_owner_select" on storage.objects for select to authenticated
  using (bucket_id = 'consents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "consents_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'consents' and (storage.foldername(name))[1] = (select auth.uid())::text);
