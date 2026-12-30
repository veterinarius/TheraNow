-- TheraNah: Demo-Daten (fiktive Praxen in Hamburg, aus dem Prototyp)
-- Läuft lokal bei `supabase db reset` und remote mit `supabase db push --include-seed`.
-- Mehrfaches Ausführen ist unschädlich. Vor dem Livegang entfernen: siehe Abschnitt unten.

insert into public.practices (id, name, contact_person, address, phone, email, website, location, status, verified_at) values
  ('00000000-0000-4000-a000-000000000001', 'Physiotherapie Müller',   'Anna Müller',    'Grindelallee 41, 20146 Hamburg',        '040 000000-1', 'kontakt@mueller.example.org',   null, extensions.st_setsrid(extensions.st_makepoint(9.9840, 53.5667), 4326)::extensions.geography, 'verified', now()),
  ('00000000-0000-4000-a000-000000000002', 'Praxis Vitalis',          'Jonas Petersen', 'Parkallee 5, 20144 Hamburg',            '040 000000-2', 'kontakt@vitalis.example.org',   null, extensions.st_setsrid(extensions.st_makepoint(9.9790, 53.5745), 4326)::extensions.geography, 'verified', now()),
  ('00000000-0000-4000-a000-000000000003', 'Physiotherapie Schmidt',  'Lea Schmidt',    'Mühlenkamp 30, 22303 Hamburg',          '040 000000-3', 'kontakt@schmidt.example.org',   null, extensions.st_setsrid(extensions.st_makepoint(10.0110, 53.5843), 4326)::extensions.geography, 'verified', now()),
  ('00000000-0000-4000-a000-000000000004', 'Praxis Bewegungsraum',    'Mira Yılmaz',    'Osterstraße 100, 20259 Hamburg',        '040 000000-4', 'kontakt@bewegungsraum.example.org', null, extensions.st_setsrid(extensions.st_makepoint(9.9530, 53.5770), 4326)::extensions.geography, 'verified', now()),
  ('00000000-0000-4000-a000-000000000005', 'Praxis Kaufmann',         'Tim Kaufmann',   'Fuhlsbüttler Straße 100, 22307 Hamburg', '040 000000-5', 'kontakt@kaufmann.example.org',  null, extensions.st_setsrid(extensions.st_makepoint(10.0480, 53.5900), 4326)::extensions.geography, 'pending',  null)
on conflict (id) do nothing;

-- Leistungen: jede Praxis bietet einen Teil des Katalogs an, mit Dauer und Preis.
insert into public.services (practice_id, treatment_slug, name, duration_min, price_cents)
select p.id, t.slug, t.name,
       case t.slug when 'lymphdrainage' then 45 when 'massage' then 30 else 30 end,
       case t.slug
         when 'physiotherapie' then 6500 when 'krankengymnastik' then 5500 when 'manuelle-therapie' then 7900
         when 'lymphdrainage' then 6900 when 'massage' then 4900 when 'elektrotherapie' then 3500
         when 'waermetherapie' then 2900 else 3900 end
from public.practices p
join public.treatments t on (
  (p.id = '00000000-0000-4000-a000-000000000001' and t.slug in ('physiotherapie', 'krankengymnastik', 'manuelle-therapie', 'lymphdrainage', 'massage')) or
  (p.id = '00000000-0000-4000-a000-000000000002' and t.slug in ('physiotherapie', 'manuelle-therapie', 'massage', 'waermetherapie')) or
  (p.id = '00000000-0000-4000-a000-000000000003' and t.slug in ('krankengymnastik', 'lymphdrainage', 'elektrotherapie', 'kinesiotaping')) or
  (p.id = '00000000-0000-4000-a000-000000000004' and t.slug in ('physiotherapie', 'krankengymnastik', 'manuelle-therapie')) or
  (p.id = '00000000-0000-4000-a000-000000000005' and t.slug in ('physiotherapie', 'massage'))
)
where p.id::text like '00000000-0000-4000-a000-00000000000_'
  and not exists (select 1 from public.services s where s.practice_id = p.id and s.treatment_slug = t.slug);

-- Freie Slots für die nächsten 14 Tage (Mo–Sa, 8–18 Uhr Berliner Zeit), nur wenn die Praxis noch keine künftigen hat.
with days as (
  select d::date as day
  from generate_series(current_date + 1, current_date + 14, interval '1 day') d
  where extract(isodow from d) < 7
),
therapists(practice_id, therapist_name, n) as (values
  ('00000000-0000-4000-a000-000000000001'::uuid, 'Max Mustermann', 1),
  ('00000000-0000-4000-a000-000000000001'::uuid, 'Sophie Lange',   2),
  ('00000000-0000-4000-a000-000000000002'::uuid, 'Jonas Petersen', 3),
  ('00000000-0000-4000-a000-000000000003'::uuid, 'Lea Schmidt',    4),
  ('00000000-0000-4000-a000-000000000003'::uuid, 'Paul Becker',    5),
  ('00000000-0000-4000-a000-000000000004'::uuid, 'Mira Yılmaz',    6)
),
candidates as (
  select th.practice_id, th.therapist_name, th.n, d.day, h.hour,
         (select s.id from public.services s
           where s.practice_id = th.practice_id
           order by s.treatment_slug
           offset (extract(doy from d.day)::int + h.hour + th.n) % (select count(*) from public.services s2 where s2.practice_id = th.practice_id)
           limit 1) as service_id
  from therapists th
  cross join days d
  cross join generate_series(8, 17) as h(hour)
  where (extract(doy from d.day)::int + h.hour + th.n) % 3 = 0
    and not exists (
      select 1 from public.availability a where a.practice_id = th.practice_id and a.starts_at > now()
    )
)
insert into public.availability (practice_id, service_id, therapist_name, starts_at, ends_at, price_cents, insurance, radius_km)
select c.practice_id, c.service_id, c.therapist_name,
       (c.day + make_time(c.hour, 0, 0)) at time zone 'Europe/Berlin',
       (c.day + make_time(c.hour, 0, 0)) at time zone 'Europe/Berlin' + make_interval(mins => s.duration_min),
       s.price_cents,
       (array['alle', 'alle', 'gesetzlich', 'privat', 'selbstzahler']::public.insurance_type[])[1 + (c.hour + c.n) % 5],
       (array[5, 10, 10, 20])[1 + (c.n + c.hour) % 4]
from candidates c
join public.services s on s.id = c.service_id;

-- Demo-Daten entfernen (vor dem Livegang):
--   delete from public.practices where id::text like '00000000-0000-4000-a000-00000000000_';
