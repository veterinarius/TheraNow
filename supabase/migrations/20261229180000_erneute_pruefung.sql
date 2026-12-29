-- Erneute Prüfung: Ändert eine freigeschaltete Praxis ihren Namen oder ihre Adresse,
-- geht sie zurück auf "pending" und ist bis zur Freigabe nicht buchbar. Gebuchte Termine bleiben bestehen.
--
-- * verified_at bleibt stehen: pending + verified_at = erneute Prüfung (statt Erstprüfung).
-- * status_reason hält die bisherigen Angaben fest, damit Admins den Unterschied sehen.
-- * Admins und Wartung per SQL (ohne angemeldetes Konto) lösen keine Prüfung aus.
-- * Nur geänderte Leerzeichen zählen nicht als Änderung.

create or replace function private.practice_recheck_on_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_name    boolean := regexp_replace(btrim(new.name), '\s+', ' ', 'g')
                       is distinct from regexp_replace(btrim(old.name), '\s+', ' ', 'g');
  v_address boolean := regexp_replace(btrim(new.address), '\s+', ' ', 'g')
                       is distinct from regexp_replace(btrim(old.address), '\s+', ' ', 'g');
begin
  if old.status <> 'verified' or new.status <> 'verified' or not (v_name or v_address) then
    return new;
  end if;
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;

  new.status            := 'pending';
  new.status_reason     := concat_ws(' ',
                             case when v_name    then 'Bisheriger Name: „' || old.name || '“.' end,
                             case when v_address then 'Bisherige Adresse: „' || old.address || '“.' end);
  new.status_changed_at := now();
  new.status_changed_by := (select auth.uid());
  return new;
end;
$$;

revoke all on function private.practice_recheck_on_change() from public, anon, authenticated;

create trigger practices_recheck_on_change
  before update of name, address on public.practices
  for each row execute function private.practice_recheck_on_change();
