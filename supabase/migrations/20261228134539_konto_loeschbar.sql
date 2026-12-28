-- Konten müssen löschbar sein (z. B. auf DSGVO-Anfrage).
-- Bisher scheiterte das: Die AGB-Zustimmung aus der Registrierung hängt nur am Konto (user_id),
-- "on delete set null" hätte eine Zeile ohne jeden Bezug erzeugt, was die Prüfregel verbietet.
--
-- Neu:
-- * Zustimmungen am Konto werden mit dem Konto gelöscht (on delete cascade).
-- * Zustimmungen zu einer Buchung hängen nur an der Buchung (appointment_id), nicht am Konto.
--   Der Nachweis zum Termin bleibt so auch nach Löschung des Kontos erhalten.

alter table public.consents drop constraint consents_user_id_fkey;
alter table public.consents
  add constraint consents_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;

-- Bestehende Buchungs-Zustimmungen vom Konto lösen
update public.consents set user_id = null where appointment_id is not null;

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

  -- Nachweis hängt an der Buchung, nicht am Konto: bleibt erhalten, auch wenn das Konto gelöscht wird.
  insert into public.consents (kind, document_version, appointment_id)
  values
    ('agb_patient',      left(trim(p_terms_version), 40), v_appt.id),
    ('stornierung',      left(trim(p_terms_version), 40), v_appt.id),
    ('gesundheitsdaten', left(trim(p_terms_version), 40), v_appt.id);

  return query select v_appt.id, v_appt.manage_token;
end;
$$;

revoke all on function public.book_slot(uuid, text, text, text, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.book_slot(uuid, text, text, text, text, boolean, boolean) to anon, authenticated;
