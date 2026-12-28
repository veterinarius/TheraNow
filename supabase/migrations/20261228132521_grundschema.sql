-- TheraNow: Grundschema
-- Tabellen, Rollen, Row-Level-Security und die Funktionen für Buchen, Stornieren, Suche und Praxis-Registrierung.
--
-- Grundsätze
-- * Jede Tabelle hat RLS. Rechte werden ausdrücklich vergeben (erst alles entziehen, dann gezielt gewähren).
-- * Buchen, Stornieren, Praxis anlegen und Praxis freischalten laufen nur über Funktionen (RPC),
--   nie über direktes INSERT/UPDATE. So bleiben Slot-Status und Buchung immer konsistent.
-- * Termine sind Gesundheitsdaten (Art. 9 DSGVO): Sichtbar nur für die Patient:in, die eigene Praxis und Admins.
-- * Hilfsfunktionen für Policies liegen im Schema "private", das nicht über die API erreichbar ist.

-- ---------------------------------------------------------------------------
-- Erweiterungen
-- ---------------------------------------------------------------------------
create extension if not exists postgis with schema extensions;     -- Umkreissuche
create extension if not exists btree_gist with schema extensions;  -- Überschneidungsschutz für Slots

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Aufzählungen
-- ---------------------------------------------------------------------------
create type public.user_role          as enum ('patient', 'practice', 'admin');
create type public.practice_status    as enum ('pending', 'verified', 'rejected', 'suspended');
create type public.practice_role      as enum ('owner', 'staff');
create type public.insurance_type     as enum ('alle', 'gesetzlich', 'privat', 'selbstzahler');
create type public.slot_status        as enum ('open', 'booked', 'cancelled');
create type public.appointment_status as enum ('confirmed', 'cancelled_by_patient', 'cancelled_by_practice', 'completed', 'no_show');
create type public.consent_kind       as enum ('agb_patient', 'stornierung', 'gesundheitsdaten', 'agb_praxis', 'datenschutz');

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------

-- Ein Profil je Konto. Die Rolle setzt nur die Datenbank (Trigger bzw. Admin), nie das Konto selbst.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'patient',
  first_name  text check (char_length(first_name) <= 100),
  last_name   text check (char_length(last_name) <= 100),
  phone       text check (char_length(phone) <= 40),
  created_at  timestamptz not null default now()
);

create table public.practices (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 2 and 150),
  contact_person  text check (char_length(contact_person) <= 150),
  address         text not null check (char_length(address) <= 300),
  phone           text check (char_length(phone) <= 40),
  email           text check (char_length(email) <= 254),
  website         text check (char_length(website) <= 300),
  -- Koordinaten der Praxis. Bis ein Geocoder angebunden ist, können sie fehlen; dann erscheint die Praxis nicht in der Umkreissuche.
  location        extensions.geography(Point, 4326),
  status          public.practice_status not null default 'pending',
  verified_at     timestamptz,
  created_at      timestamptz not null default now()
);

-- Wer zu einer Praxis gehört. Heute: ein Konto je Praxis (owner). Vorbereitet für Team-Mitglieder (staff).
create table public.practice_members (
  practice_id  uuid not null references public.practices (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  role         public.practice_role not null default 'staff',
  created_at   timestamptz not null default now(),
  primary key (practice_id, user_id)
);

-- Behandlungskatalog (für Suche und Registrierung).
create table public.treatments (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  name        text not null unique,
  sort_order  int not null default 0
);

-- Leistungen einer Praxis. Entweder aus dem Katalog (treatment_slug) oder frei benannt ("Sonstige").
create table public.services (
  id                uuid primary key default gen_random_uuid(),
  practice_id       uuid not null references public.practices (id) on delete cascade,
  treatment_slug    text references public.treatments (slug),
  name              text not null check (char_length(name) between 2 and 120),
  duration_min      int not null default 30 check (duration_min between 5 and 240),
  price_cents       int check (price_cents >= 0),
  active            boolean not null default true,
  created_at        timestamptz not null default now(),
  unique (id, practice_id)
);

-- Freie Termine (Slots), die eine Praxis einstellt.
create table public.availability (
  id              uuid primary key default gen_random_uuid(),
  practice_id     uuid not null references public.practices (id) on delete cascade,
  service_id      uuid not null,
  therapist_name  text not null check (char_length(therapist_name) between 2 and 120),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  price_cents     int not null check (price_cents >= 0),
  insurance       public.insurance_type not null default 'alle',
  radius_km       int not null default 10 check (radius_km between 1 and 100),
  status          public.slot_status not null default 'open',
  created_at      timestamptz not null default now(),
  -- Die Leistung muss zur selben Praxis gehören.
  foreign key (service_id, practice_id) references public.services (id, practice_id) on delete cascade,
  check (ends_at > starts_at),
  check (ends_at - starts_at <= interval '4 hours'),
  -- Ein:e Therapeut:in kann nicht zwei Slots gleichzeitig haben.
  constraint availability_no_overlap exclude using gist (
    practice_id with =,
    (lower(therapist_name)) with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);

-- Gebuchte Termine. Kontaktdaten werden beim Buchen kopiert, damit auch Gastbuchungen ohne Konto funktionieren.
create table public.appointments (
  id              uuid primary key default gen_random_uuid(),
  slot_id         uuid not null references public.availability (id) on delete restrict,
  practice_id     uuid not null references public.practices (id) on delete restrict,
  patient_id      uuid references public.profiles (id) on delete set null,  -- null bei Gastbuchung
  contact_name    text not null check (char_length(contact_name) between 2 and 150),
  contact_phone   text not null check (char_length(contact_phone) between 5 and 40),
  contact_email   text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 254),
  price_cents     int not null check (price_cents >= 0),
  status          public.appointment_status not null default 'confirmed',
  -- Geheimer Schlüssel für Gäste, um ihren Termin später ohne Konto zu verwalten. Für niemanden per API lesbar.
  manage_token    uuid not null default gen_random_uuid() unique,
  created_at      timestamptz not null default now(),
  cancelled_at    timestamptz,
  cancelled_by    uuid references auth.users (id) on delete set null,
  cancel_reason   text check (char_length(cancel_reason) <= 500)
);

-- Ein Slot kann nur eine gültige Buchung haben.
create unique index appointments_one_active_per_slot on public.appointments (slot_id) where status = 'confirmed';

-- Nachweis der Einwilligungen (AGB, Stornierung, Gesundheitsdaten) mit Dokumentversion und Zeitpunkt.
create table public.consents (
  id                uuid primary key default gen_random_uuid(),
  kind              public.consent_kind not null,
  document_version  text not null check (char_length(document_version) between 1 and 40),
  user_id           uuid references auth.users (id) on delete set null,
  appointment_id    uuid references public.appointments (id) on delete cascade,
  practice_id       uuid references public.practices (id) on delete cascade,
  accepted_at       timestamptz not null default now(),
  check (user_id is not null or appointment_id is not null or practice_id is not null)
);

-- Indizes
create index practices_location_idx        on public.practices using gist (location);
create index practices_status_idx          on public.practices (status);
create index practice_members_user_idx     on public.practice_members (user_id);
create index services_practice_idx         on public.services (practice_id);
create index availability_open_starts_idx  on public.availability (starts_at) where status = 'open';
create index availability_practice_idx     on public.availability (practice_id, starts_at);
create index availability_service_idx      on public.availability (service_id);
create index appointments_patient_idx      on public.appointments (patient_id);
create index appointments_practice_idx     on public.appointments (practice_id, created_at desc);
create index consents_user_idx             on public.consents (user_id);
create index consents_appointment_idx      on public.consents (appointment_id);
create index consents_practice_idx         on public.consents (practice_id);

-- ---------------------------------------------------------------------------
-- Hilfsfunktionen für Policies (security definer, damit RLS sich nicht selbst aufruft)
-- ---------------------------------------------------------------------------
create or replace function private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create or replace function private.my_practice_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select practice_id from public.practice_members where user_id = (select auth.uid());
$$;

create or replace function private.my_owned_practice_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select practice_id from public.practice_members where user_id = (select auth.uid()) and role = 'owner';
$$;

create or replace function private.verified_practice_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.practices where status = 'verified';
$$;

-- ---------------------------------------------------------------------------
-- Profil automatisch anlegen, wenn sich jemand registriert
-- Erwartete user_metadata beim signUp: role ('patient' | 'practice'), first_name, last_name, phone,
-- terms_version (Version der AGB, denen bei der Registrierung zugestimmt wurde).
-- 'admin' lässt sich so nie setzen.
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  new_role public.user_role := case when meta->>'role' = 'practice' then 'practice' else 'patient' end;
begin
  insert into public.profiles (id, role, first_name, last_name, phone)
  values (
    new.id,
    new_role,
    left(nullif(trim(meta->>'first_name'), ''), 100),
    left(nullif(trim(meta->>'last_name'), ''), 100),
    left(nullif(trim(meta->>'phone'), ''), 40)
  );

  if nullif(trim(meta->>'terms_version'), '') is not null then
    insert into public.consents (kind, document_version, user_id)
    values (
      case when new_role = 'practice' then 'agb_praxis'::public.consent_kind else 'agb_patient'::public.consent_kind end,
      left(trim(meta->>'terms_version'), 40),
      new.id
    );
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-Level-Security
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.practices         enable row level security;
alter table public.practice_members  enable row level security;
alter table public.treatments        enable row level security;
alter table public.services          enable row level security;
alter table public.availability      enable row level security;
alter table public.appointments      enable row level security;
alter table public.consents          enable row level security;

-- profiles: nur das eigene Profil; Admins sehen alle.
create policy "profiles: eigenes lesen" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "profiles: eigenes ändern" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- practices: freigeschaltete Praxen sind öffentlich; eigene Praxis und Admins sehen alles.
create policy "practices: öffentlich oder eigene" on public.practices
  for select to anon, authenticated
  using (
    status = 'verified'
    or id in (select private.my_practice_ids())
    or (select private.is_admin())
  );
create policy "practices: Inhaber ändern" on public.practices
  for update to authenticated
  using (id in (select private.my_owned_practice_ids()))
  with check (id in (select private.my_owned_practice_ids()));

-- practice_members: eigene Mitgliedschaften und Kolleg:innen derselben Praxis.
create policy "practice_members: eigene Praxis" on public.practice_members
  for select to authenticated
  using (practice_id in (select private.my_practice_ids()) or (select private.is_admin()));

-- treatments: öffentlicher Katalog.
create policy "treatments: alle lesen" on public.treatments
  for select to anon, authenticated
  using (true);

-- services: Leistungen freigeschalteter Praxen sind öffentlich; Mitglieder pflegen ihre eigenen.
create policy "services: öffentlich oder eigene" on public.services
  for select to anon, authenticated
  using (
    practice_id in (select private.verified_practice_ids())
    or practice_id in (select private.my_practice_ids())
    or (select private.is_admin())
  );
create policy "services: Mitglieder anlegen" on public.services
  for insert to authenticated
  with check (practice_id in (select private.my_practice_ids()));
create policy "services: Mitglieder ändern" on public.services
  for update to authenticated
  using (practice_id in (select private.my_practice_ids()))
  with check (practice_id in (select private.my_practice_ids()));
create policy "services: Mitglieder löschen" on public.services
  for delete to authenticated
  using (practice_id in (select private.my_practice_ids()));

-- availability: offene, künftige Slots freigeschalteter Praxen sind öffentlich.
-- Mitglieder sehen und pflegen alle Slots ihrer Praxis, gebuchte Slots aber nicht mehr ändern oder löschen.
create policy "availability: öffentlich oder eigene" on public.availability
  for select to anon, authenticated
  using (
    (status = 'open' and starts_at > now() and practice_id in (select private.verified_practice_ids()))
    or practice_id in (select private.my_practice_ids())
    or (select private.is_admin())
  );
create policy "availability: Mitglieder anlegen" on public.availability
  for insert to authenticated
  with check (practice_id in (select private.my_practice_ids()) and status = 'open');
create policy "availability: Mitglieder ändern" on public.availability
  for update to authenticated
  using (practice_id in (select private.my_practice_ids()) and status = 'open')
  with check (practice_id in (select private.my_practice_ids()) and status in ('open', 'cancelled'));
create policy "availability: Mitglieder löschen" on public.availability
  for delete to authenticated
  using (practice_id in (select private.my_practice_ids()) and status <> 'booked');

-- appointments: Patient:in, die eigene Praxis und Admins. Schreiben nur über Funktionen.
create policy "appointments: Beteiligte lesen" on public.appointments
  for select to authenticated
  using (
    patient_id = (select auth.uid())
    or practice_id in (select private.my_practice_ids())
    or (select private.is_admin())
  );

-- consents: eigene Einwilligungen und Admins. Schreiben nur über Funktionen/Trigger.
create policy "consents: eigene lesen" on public.consents
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Tabellenrechte: erst alles entziehen, dann gezielt (auch spaltenweise) vergeben
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

grant select on public.treatments to anon, authenticated;

grant select (id, name, address, phone, email, website, location, status) on public.practices to anon;
grant select (id, name, contact_person, address, phone, email, website, location, status, verified_at, created_at)
  on public.practices to authenticated;
grant update (name, contact_person, address, phone, email, website, location) on public.practices to authenticated;

grant select on public.practice_members to authenticated;

grant select on public.services to anon, authenticated;
grant insert (practice_id, treatment_slug, name, duration_min, price_cents, active),
      update (treatment_slug, name, duration_min, price_cents, active),
      delete on public.services to authenticated;

grant select on public.availability to anon, authenticated;
grant insert (practice_id, service_id, therapist_name, starts_at, ends_at, price_cents, insurance, radius_km),
      update (service_id, therapist_name, starts_at, ends_at, price_cents, insurance, radius_km, status),
      delete on public.availability to authenticated;

grant select (id, slot_id, practice_id, patient_id, contact_name, contact_phone, contact_email, price_cents,
              status, created_at, cancelled_at, cancelled_by, cancel_reason)
  on public.appointments to authenticated;   -- manage_token bewusst nicht

grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone) on public.profiles to authenticated;

grant select on public.consents to authenticated;

-- Policies dürfen die Hilfsfunktionen aufrufen; über die API ist "private" nicht erreichbar.
grant usage on schema private to anon, authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.is_admin(), private.my_practice_ids(), private.my_owned_practice_ids(),
  private.verified_practice_ids() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funktionen (RPC)
-- ---------------------------------------------------------------------------

-- Freie Termine im Umkreis suchen. Zeiträume und Tageszeiten gelten in Europe/Berlin.
-- p_day_parts: Werte aus 'vormittag' (< 12 Uhr), 'nachmittag' (12–17 Uhr), 'abend' (ab 17 Uhr); null = alle.
-- Ein Slot erscheint nur, wenn er im Suchradius UND im von der Praxis gewählten Radius liegt.
create or replace function public.search_slots(
  p_lat         double precision,
  p_lng         double precision,
  p_radius_km   int default 10,
  p_treatment   text default null,
  p_from        date default null,
  p_to          date default null,
  p_day_parts   text[] default null,
  p_limit       int default 50
)
returns table (
  slot_id         uuid,
  practice_id     uuid,
  practice_name   text,
  address         text,
  service_name    text,
  treatment_slug  text,
  therapist_name  text,
  starts_at       timestamptz,
  ends_at         timestamptz,
  duration_min    int,
  price_cents     int,
  insurance       public.insurance_type,
  distance_km     numeric
)
language sql stable security invoker set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  )
  select
    a.id, p.id, p.name, p.address, s.name, s.treatment_slug, a.therapist_name,
    a.starts_at, a.ends_at,
    (extract(epoch from (a.ends_at - a.starts_at)) / 60)::int,
    a.price_cents, a.insurance,
    round((extensions.st_distance(p.location, o.g) / 1000)::numeric, 1)
  from public.availability a
  join public.practices p on p.id = a.practice_id
  join public.services s on s.id = a.service_id
  cross join origin o
  where a.status = 'open'
    and a.starts_at > now()
    and p.status = 'verified'
    and p.location is not null
    and extensions.st_dwithin(p.location, o.g, least(greatest(p_radius_km, 1), 100) * 1000)
    and extensions.st_dwithin(p.location, o.g, a.radius_km * 1000)
    and (p_treatment is null or s.treatment_slug = p_treatment)
    and (p_from is null or (a.starts_at at time zone 'Europe/Berlin')::date >= p_from)
    and (p_to   is null or (a.starts_at at time zone 'Europe/Berlin')::date <= p_to)
    and (
      p_day_parts is null
      or ('vormittag'  = any (p_day_parts) and extract(hour from a.starts_at at time zone 'Europe/Berlin') < 12)
      or ('nachmittag' = any (p_day_parts) and extract(hour from a.starts_at at time zone 'Europe/Berlin') between 12 and 16)
      or ('abend'      = any (p_day_parts) and extract(hour from a.starts_at at time zone 'Europe/Berlin') >= 17)
    )
  order by a.starts_at, 13
  limit least(greatest(p_limit, 1), 200);
$$;

-- Termin buchen (mit oder ohne Konto). Sperrt den Slot, damit er nicht doppelt vergeben wird,
-- und speichert die Einwilligungen mit Dokumentversion.
-- Gibt die Termin-ID und für Gäste den Verwaltungsschlüssel zurück.
create or replace function public.book_slot(
  p_slot_id                 uuid,
  p_contact_name            text,
  p_contact_phone           text,
  p_contact_email           text,
  p_terms_version           text,
  p_accept_terms            boolean,
  p_accept_health_data      boolean
)
returns table (appointment_id uuid, manage_token uuid)
language plpgsql volatile security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_slot   public.availability%rowtype;
  v_appt   public.appointments%rowtype;
  v_uid    uuid := auth.uid();
begin
  if not coalesce(p_accept_terms, false) or not coalesce(p_accept_health_data, false) then
    raise exception 'Zustimmung zu AGB, Stornierungsbedingungen und Verarbeitung der Gesundheitsdaten ist erforderlich'
      using errcode = 'P0001', hint = 'consent_required';
  end if;
  if nullif(trim(p_terms_version), '') is null then
    raise exception 'AGB-Version fehlt' using errcode = 'P0001', hint = 'terms_version_missing';
  end if;

  select a.* into v_slot
  from public.availability a
  join public.practices p on p.id = a.practice_id
  where a.id = p_slot_id and p.status = 'verified'
  for update of a;

  if not found or v_slot.status <> 'open' or v_slot.starts_at <= now() then
    raise exception 'Dieser Termin ist nicht mehr verfügbar' using errcode = 'P0001', hint = 'slot_unavailable';
  end if;

  insert into public.appointments (slot_id, practice_id, patient_id, contact_name, contact_phone, contact_email, price_cents)
  values (v_slot.id, v_slot.practice_id, v_uid, trim(p_contact_name), trim(p_contact_phone), lower(trim(p_contact_email)), v_slot.price_cents)
  returning * into v_appt;

  update public.availability set status = 'booked' where id = v_slot.id;

  insert into public.consents (kind, document_version, user_id, appointment_id)
  values
    ('agb_patient',      left(trim(p_terms_version), 40), v_uid, v_appt.id),
    ('stornierung',      left(trim(p_terms_version), 40), v_uid, v_appt.id),
    ('gesundheitsdaten', left(trim(p_terms_version), 40), v_uid, v_appt.id);

  return query select v_appt.id, v_appt.manage_token;
end;
$$;

-- Termin stornieren: Patient:in (eigener Termin), Mitglied der Praxis oder Admin; nur vor Terminbeginn.
-- Der Slot wird wieder frei.
create or replace function public.cancel_appointment(p_appointment_id uuid, p_reason text default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_appt      public.appointments%rowtype;
  v_starts    timestamptz;
  v_uid       uuid := auth.uid();
  v_status    public.appointment_status;
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'Termin nicht gefunden' using errcode = 'P0002';
  end if;

  if v_appt.patient_id = v_uid then
    v_status := 'cancelled_by_patient';
  elsif v_appt.practice_id in (select private.my_practice_ids()) or private.is_admin() then
    v_status := 'cancelled_by_practice';
  else
    raise exception 'Termin nicht gefunden' using errcode = 'P0002';  -- bewusst ohne Hinweis, dass es ihn gibt
  end if;

  if v_appt.status <> 'confirmed' then
    raise exception 'Dieser Termin ist nicht mehr aktiv' using errcode = 'P0001', hint = 'not_active';
  end if;

  select starts_at into v_starts from public.availability where id = v_appt.slot_id for update;
  if v_starts <= now() then
    raise exception 'Der Termin hat bereits begonnen' using errcode = 'P0001', hint = 'already_started';
  end if;

  update public.appointments
  set status = v_status, cancelled_at = now(), cancelled_by = v_uid, cancel_reason = left(nullif(trim(p_reason), ''), 500)
  where id = v_appt.id;

  update public.availability set status = 'open' where id = v_appt.slot_id;
end;
$$;

-- Praxis registrieren: legt Praxis (Status 'pending'), Inhaber-Mitgliedschaft, Leistungen und AGB-Zustimmung an.
-- Nur für angemeldete Konten mit Rolle 'practice', die noch keine Praxis haben.
create or replace function public.register_practice(
  p_name            text,
  p_contact_person  text,
  p_address         text,
  p_phone           text,
  p_email           text,
  p_website         text,
  p_treatments      text[],
  p_other_service   text,
  p_terms_version   text,
  p_lat             double precision default null,
  p_lng             double precision default null
)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_id   uuid;
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and role = 'practice') then
    raise exception 'Nur Praxis-Konten können eine Praxis registrieren' using errcode = '42501';
  end if;
  if exists (select 1 from public.practice_members where user_id = v_uid) then
    raise exception 'Für dieses Konto ist bereits eine Praxis registriert' using errcode = 'P0001', hint = 'already_registered';
  end if;
  if nullif(trim(p_terms_version), '') is null then
    raise exception 'AGB-Version fehlt' using errcode = 'P0001', hint = 'terms_version_missing';
  end if;

  insert into public.practices (name, contact_person, address, phone, email, website, location)
  values (
    trim(p_name), nullif(trim(p_contact_person), ''), trim(p_address), nullif(trim(p_phone), ''),
    nullif(lower(trim(p_email)), ''), nullif(trim(p_website), ''),
    case when p_lat is not null and p_lng is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end
  )
  returning id into v_id;

  insert into public.practice_members (practice_id, user_id, role) values (v_id, v_uid, 'owner');

  insert into public.services (practice_id, treatment_slug, name)
  select v_id, t.slug, t.name from public.treatments t where t.slug = any (coalesce(p_treatments, '{}'));

  if nullif(trim(p_other_service), '') is not null then
    insert into public.services (practice_id, name) values (v_id, left(trim(p_other_service), 120));
  end if;

  insert into public.consents (kind, document_version, user_id, practice_id)
  values ('agb_praxis', left(trim(p_terms_version), 40), v_uid, v_id);

  return v_id;
end;
$$;

-- Admin: Praxis freischalten, ablehnen oder sperren.
create or replace function public.set_practice_status(p_practice_id uuid, p_status public.practice_status)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Nur für Admins' using errcode = '42501';
  end if;
  update public.practices
  set status = p_status,
      verified_at = case when p_status = 'verified' then coalesce(verified_at, now()) else verified_at end
  where id = p_practice_id;
  if not found then
    raise exception 'Praxis nicht gefunden' using errcode = 'P0002';
  end if;
end;
$$;

-- Ausführungsrechte: standardmäßig niemand, dann gezielt.
revoke all on function public.search_slots(double precision, double precision, int, text, date, date, text[], int) from public, anon, authenticated;
revoke all on function public.book_slot(uuid, text, text, text, text, boolean, boolean) from public, anon, authenticated;
revoke all on function public.cancel_appointment(uuid, text) from public, anon, authenticated;
revoke all on function public.register_practice(text, text, text, text, text, text, text[], text, text, double precision, double precision) from public, anon, authenticated;
revoke all on function public.set_practice_status(uuid, public.practice_status) from public, anon, authenticated;

grant execute on function public.search_slots(double precision, double precision, int, text, date, date, text[], int) to anon, authenticated;
grant execute on function public.book_slot(uuid, text, text, text, text, boolean, boolean) to anon, authenticated;
grant execute on function public.cancel_appointment(uuid, text) to authenticated;
grant execute on function public.register_practice(text, text, text, text, text, text, text[], text, text, double precision, double precision) to authenticated;
grant execute on function public.set_practice_status(uuid, public.practice_status) to authenticated;

-- ---------------------------------------------------------------------------
-- Stammdaten: Behandlungskatalog (aus Registrierung und Suche)
-- ---------------------------------------------------------------------------
insert into public.treatments (slug, name, sort_order) values
  ('physiotherapie',     'Physiotherapie',           10),
  ('krankengymnastik',   'Krankengymnastik (KG)',    20),
  ('manuelle-therapie',  'Manuelle Therapie (MT)',   30),
  ('lymphdrainage',      'Lymphdrainage',            40),
  ('massage',            'Massage',                  50),
  ('elektrotherapie',    'Elektrotherapie',          60),
  ('waermetherapie',     'Wärmetherapie',            70),
  ('kinesiotaping',      'Kinesiotaping',            80)
on conflict (slug) do nothing;
