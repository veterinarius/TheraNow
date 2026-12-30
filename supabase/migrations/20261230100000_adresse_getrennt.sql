-- Adresse getrennt erfassen: Praxen mit Straße, PLZ und Stadt, Patient:innen mit PLZ.
--
-- Praxen: street, postal_code und city sind die neuen Eingabefelder. Die bisherige Spalte address bleibt
-- als zusammengesetzte Anzeigeform ("Straße, PLZ Stadt") erhalten, damit Suche, Buchung, Admin-Ansicht und
-- die Trigger für Koordinaten und erneute Prüfung unverändert weiterarbeiten. Gesetzt wird sie nur noch
-- vom Trigger practices_0_compose_address (läuft wegen des Namens vor den anderen BEFORE-Triggern).

-- ---------------------------------------------------------------------------
-- Praxen
-- ---------------------------------------------------------------------------
alter table public.practices
  add column street      text check (char_length(street) between 2 and 200),
  add column postal_code text check (postal_code ~ '^[0-9]{5}$'),
  add column city        text check (char_length(city) between 2 and 100);

-- Bestehende Adressen der Form "Straße Nr, 12345 Stadt" aufteilen
update public.practices
set street      = btrim(m[1]),
    postal_code = m[2],
    city        = btrim(m[3])
from (
  select id, regexp_match(btrim(address), '^(.+?),?\s+([0-9]{5})\s+(.+)$') as m
  from public.practices
) x
where practices.id = x.id and x.m is not null;

create or replace function private.practice_compose_address()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.street is null or new.postal_code is null or new.city is null then
    return new;
  end if;
  new.street := regexp_replace(btrim(new.street), '\s+', ' ', 'g');
  new.city   := regexp_replace(btrim(new.city), '\s+', ' ', 'g');
  new.address := new.street || ', ' || new.postal_code || ' ' || new.city;
  return new;
end;
$$;

revoke all on function private.practice_compose_address() from public, anon, authenticated;

create trigger practices_0_compose_address
  before insert or update of street, postal_code, city on public.practices
  for each row execute function private.practice_compose_address();

-- Spaltenbezogene Trigger feuern nur für Spalten in der SET-Liste: neue Spalten ergänzen.
drop trigger practices_location_from_address on public.practices;
create trigger practices_location_from_address
  before insert or update of address, location, street, postal_code, city on public.practices
  for each row execute function private.practice_location_from_address();

drop trigger practices_recheck_on_change on public.practices;
create trigger practices_recheck_on_change
  before update of name, address, street, postal_code, city on public.practices
  for each row execute function private.practice_recheck_on_change();

-- Rechte: Praxen ändern die Adresse nur noch über die drei Felder.
grant select (street, postal_code, city) on public.practices to anon, authenticated;
revoke update (address) on public.practices from authenticated;
grant update (street, postal_code, city) on public.practices to authenticated;

-- Praxis registrieren: Adresse getrennt, PLZ muss es geben (sonst ist die Praxis in der Suche unauffindbar).
revoke all on function public.register_practice(text, text, text, text, text, text, text[], text, text, double precision, double precision) from authenticated;
drop function public.register_practice(text, text, text, text, text, text, text[], text, text, double precision, double precision);

create function public.register_practice(
  p_name            text,
  p_contact_person  text,
  p_street          text,
  p_postal_code     text,
  p_city            text,
  p_phone           text,
  p_email           text,
  p_website         text,
  p_treatments      text[],
  p_other_service   text,
  p_terms_version   text
)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_id   uuid;
  v_plz  text := btrim(p_postal_code);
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
  if v_plz is null or not exists (select 1 from public.postal_codes where postal_code = v_plz) then
    raise exception 'Unbekannte Postleitzahl' using errcode = 'P0001', hint = 'unknown_postal_code';
  end if;

  insert into public.practices (name, contact_person, address, street, postal_code, city, phone, email, website)
  values (
    trim(p_name), nullif(trim(p_contact_person), ''),
    '',  -- wird von practices_0_compose_address gesetzt
    trim(p_street), v_plz, trim(p_city),
    nullif(trim(p_phone), ''), nullif(lower(trim(p_email)), ''), nullif(trim(p_website), '')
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

revoke all on function public.register_practice(text, text, text, text, text, text, text, text, text[], text, text) from public, anon, authenticated;
grant execute on function public.register_practice(text, text, text, text, text, text, text, text, text[], text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Patient:innen: Postleitzahl im Profil
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column postal_code text check (postal_code ~ '^[0-9]{5}$');

grant update (postal_code) on public.profiles to authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  new_role public.user_role := case when meta->>'role' = 'practice' then 'practice' else 'patient' end;
  v_plz text := nullif(btrim(meta->>'postal_code'), '');
begin
  insert into public.profiles (id, role, first_name, last_name, phone, postal_code)
  values (
    new.id,
    new_role,
    left(nullif(trim(meta->>'first_name'), ''), 100),
    left(nullif(trim(meta->>'last_name'), ''), 100),
    left(nullif(trim(meta->>'phone'), ''), 40),
    case when v_plz ~ '^[0-9]{5}$' then v_plz end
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
