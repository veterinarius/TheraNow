-- Freischaltung von Praxen durch Admins
--
-- Statuswechsel werden an der Praxis festgehalten: wann, von wem und mit welchem
-- Grund (bei Ablehnung oder Sperre). Der Grund ist für die Praxis selbst lesbar,
-- damit ihr Dashboard erklären kann, warum sie nicht sichtbar ist.

alter table public.practices
  add column status_reason     text check (char_length(status_reason) <= 1000),
  add column status_changed_at timestamptz,
  add column status_changed_by uuid references public.profiles (id) on delete set null;

-- Praxis und Admin dürfen die neuen Felder lesen (Zeilen-Filter regelt die RLS-Policy).
-- status_changed_by bleibt Admins vorbehalten: Admin-Konten sollen nicht nach außen sichtbar sein.
grant select (status_reason, status_changed_at) on public.practices to authenticated;

-- Alte Signatur ersetzen: Grund ist optional, bei Freischaltung wird er geleert.
drop function if exists public.set_practice_status(uuid, public.practice_status);

create or replace function public.set_practice_status(
  p_practice_id uuid,
  p_status      public.practice_status,
  p_reason      text default null
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not private.is_admin() then
    raise exception 'Nur für Admins' using errcode = '42501';
  end if;
  if p_status = 'pending' then
    raise exception 'Eine Praxis kann nicht zurück auf „wartend“ gesetzt werden' using errcode = '22023';
  end if;
  if char_length(v_reason) > 1000 then
    raise exception 'Begründung zu lang' using errcode = '22001';
  end if;

  update public.practices
  set status            = p_status,
      verified_at       = case when p_status = 'verified' then coalesce(verified_at, now()) else verified_at end,
      status_reason     = case when p_status = 'verified' then null else v_reason end,
      status_changed_at = now(),
      status_changed_by = auth.uid()
  where id = p_practice_id;

  if not found then
    raise exception 'Praxis nicht gefunden' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_practice_status(uuid, public.practice_status, text) from public, anon, authenticated;
grant execute on function public.set_practice_status(uuid, public.practice_status, text) to authenticated;

-- Admin-Übersicht: Praxen mit Inhaber:in und Kennzahlen in einem Aufruf.
-- Nur für Admins; liefert sonst einen Fehler statt einer leeren Liste.
create or replace function public.admin_practices(p_status public.practice_status default null)
returns table (
  id                uuid,
  name              text,
  contact_person    text,
  address           text,
  phone             text,
  email             text,
  website           text,
  has_location      boolean,
  status            public.practice_status,
  status_reason     text,
  status_changed_at timestamptz,
  verified_at       timestamptz,
  created_at        timestamptz,
  owner_name        text,
  owner_phone       text,
  services          text[],
  open_slots        int,
  booked_total      int
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Nur für Admins' using errcode = '42501';
  end if;

  return query
  select p.id, p.name, p.contact_person, p.address, p.phone, p.email, p.website,
         p.location is not null,
         p.status, p.status_reason, p.status_changed_at, p.verified_at, p.created_at,
         nullif(btrim(concat_ws(' ', o.first_name, o.last_name)), ''),
         o.phone,
         coalesce((select array_agg(s.name order by s.name) from public.services s
                   where s.practice_id = p.id and s.active), '{}'),
         (select count(*)::int from public.availability a
          where a.practice_id = p.id and a.status = 'open' and a.starts_at > now()),
         (select count(*)::int from public.appointments ap where ap.practice_id = p.id)
  from public.practices p
  left join lateral (
    select pr.first_name, pr.last_name, pr.phone
    from public.practice_members m
    join public.profiles pr on pr.id = m.user_id
    where m.practice_id = p.id and m.role = 'owner'
    order by m.created_at
    limit 1
  ) o on true
  where p_status is null or p.status = p_status
  order by case p.status when 'pending' then 0 else 1 end, p.created_at desc;
end;
$$;

revoke all on function public.admin_practices(public.practice_status) from public, anon, authenticated;
grant execute on function public.admin_practices(public.practice_status) to authenticated;
