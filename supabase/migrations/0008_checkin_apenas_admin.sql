-- O check-in é só de admins. A função roda como security definer, então current_user nunca é
-- 'authenticated' e a trava não valia; a verificação passa a usar auth.uid().
create or replace function private.attendee_check_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare cap int; cnt int; is_cancelled boolean;
begin
  select capacity, going_count, cancelled into cap, cnt, is_cancelled from public.events where id = new.event_id for update;
  if is_cancelled then raise exception 'Este encontro foi cancelado'; end if;
  if new.status = 'going' and cap is not null
     and (tg_op = 'INSERT' or old.status <> 'going') and cnt >= cap then
    raise exception 'Encontro lotado';
  end if;
  if (select auth.uid()) is not null
     and not private.is_admin((select group_id from public.events where id = new.event_id)) then
    new.checked_in_at := case when tg_op = 'INSERT' then null else old.checked_in_at end;
  end if;
  return new;
end; $$;
