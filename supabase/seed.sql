-- =====================================================================
-- Przykładowe dane testowe (fikcyjne osoby).
-- Uruchom w SQL Editor PO utworzeniu konta kosmetyczki w Supabase Auth.
-- Dane zostaną przypisane do pierwszego użytkownika w auth.users.
-- Nie uruchamiaj na produkcji z prawdziwymi klientkami.
-- =====================================================================
do $$
declare
  uid uuid := (select id from auth.users order by created_at limit 1);
  c1 uuid := gen_random_uuid();
  c2 uuid := gen_random_uuid();
  c3 uuid := gen_random_uuid();
  t1 uuid := gen_random_uuid();
begin
  if uid is null then
    raise exception 'Najpierw utwórz konto kosmetyczki (Authentication → Users → Add user).';
  end if;

  insert into public.clients (id, owner_id, first_name, last_name, phone, email, health, health_updated_at, preferences, source)
  values
    (c1, uid, 'Anna', 'Testowa', '+48 600 100 200', 'anna.testowa@example.com',
     '{"glue_allergy":{"answer":false},"other_allergies":{"answer":true,"details":"Lateks"},"eye_disease":{"answer":false},"contact_lenses":{"answer":true,"details":"Soczewki miesięczne"},"pregnancy":{"answer":false},"medications":{"answer":false},"eye_surgery":{"answer":false},"sensitive_eyes":{"answer":false},"skin_conditions":{"answer":false},"previous_reaction":{"answer":false},"chemotherapy":{"answer":false}}',
     now() - interval '60 days',
     '{"method":"Objętość 2–3D","length":"10–12 mm","curl":"C","thickness":"0,07","style":"Kocie oko","color":"Czarny","notes":"Lubi efekt naturalny w kącikach wewnętrznych"}',
     'formularz'),
    (c2, uid, 'Katarzyna', 'Przykładowa', '+48 600 300 400', 'kasia.przyklad@example.com',
     '{"glue_allergy":{"answer":true,"details":"Zaczerwienienie po kleju z cyjanoakrylanem etylu – używać kleju dla wrażliwych"},"eye_disease":{"answer":false},"contact_lenses":{"answer":false},"pregnancy":{"answer":false},"medications":{"answer":true,"details":"Leki na alergię sezonową"},"sensitive_eyes":{"answer":true,"details":"Łzawienie przy wietrze"}}',
     now() - interval '20 days',
     '{"method":"1:1 klasyczna","length":"9–11 mm","curl":"B","thickness":"0,15","style":"Naturalny","color":"Brązowy"}',
     'panel'),
    (c3, uid, 'Magdalena', 'Demo', '+48 600 500 600', null, '{}', null, '{}', 'panel');

  insert into public.treatments (id, owner_id, client_id, starts_at, duration_min, type, status, materials, notes, price)
  values
    (t1, uid, c1, now() - interval '35 days', 150, 'Aplikacja – objętość 2–3D', 'wykonana',
     'Klej: Sensitive 1–2 s; rzęsy C 0,07, długości 9–12 mm', 'Pierwsza aplikacja, bez reakcji.', 280),
    (gen_random_uuid(), uid, c1, now() - interval '14 days', 90, 'Uzupełnienie (2–3 tyg.)', 'wykonana',
     'Klej: Sensitive; rzęsy C 0,07, 10–12 mm', 'Retencja ok. 60%.', 180),
    (gen_random_uuid(), uid, c2, now() - interval '20 days', 120, 'Aplikacja 1:1', 'wykonana',
     'Klej dla wrażliwych (bez oparów); rzęsy B 0,15', 'Oczy zamknięte w pełni, płatki hydrożelowe.', 220),
    (gen_random_uuid(), uid, c1, date_trunc('day', now()) + interval '3 days 10 hours', 90, 'Uzupełnienie (2–3 tyg.)', 'zaplanowana',
     null, null, 180),
    (gen_random_uuid(), uid, c2, date_trunc('day', now()) + interval '5 days 14 hours', 90, 'Uzupełnienie (2–3 tyg.)', 'zaplanowana',
     null, 'Pamiętać o kleju dla wrażliwych!', 180);

  insert into public.notes (owner_id, client_id, content, created_at)
  values
    (uid, c1, 'Klientka woli wizyty przed południem. Lubi rozmawiać o podróżach.', now() - interval '35 days'),
    (uid, c2, 'Przy ostatniej wizycie lekkie łzawienie – skrócić czas pracy przy kąciku zewnętrznym.', now() - interval '20 days');

  insert into public.recommendations (owner_id, client_id, treatment_id, template_key, title, content, sent_to, sent_at)
  values
    (uid, c1, t1, 'przedluzanie', 'Zalecenia po przedłużaniu rzęs',
     'Przez pierwsze 24–48 godzin nie mocz rzęs…', 'anna.testowa@example.com', now() - interval '35 days');
end;
$$;
