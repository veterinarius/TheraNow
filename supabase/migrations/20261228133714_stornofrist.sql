-- Stornofrist: Patient:innen können online bis 6 Stunden vor Terminbeginn stornieren.
-- Danach geht es nur noch über die Praxis (Ausfallgebühr laut Stornierungsbedingungen möglich).
-- Praxis und Admin können weiterhin bis Terminbeginn stornieren.

create or replace function private.patient_cancel_window()
returns interval
language sql immutable
as $$ select interval '6 hours' $$;

grant execute on function private.patient_cancel_window() to anon, authenticated;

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

  if v_status = 'cancelled_by_patient' and v_starts - now() < private.patient_cancel_window() then
    raise exception 'Online-Stornierung ist nur bis 6 Stunden vor Terminbeginn möglich. Bitte wende dich direkt an die Praxis.'
      using errcode = 'P0001', hint = 'cancel_deadline_passed';
  end if;

  update public.appointments
  set status = v_status, cancelled_at = now(), cancelled_by = v_uid, cancel_reason = left(nullif(trim(p_reason), ''), 500)
  where id = v_appt.id;

  update public.availability set status = 'open' where id = v_appt.slot_id;
end;
$$;

revoke all on function public.cancel_appointment(uuid, text) from public, anon, authenticated;
grant execute on function public.cancel_appointment(uuid, text) to authenticated;
