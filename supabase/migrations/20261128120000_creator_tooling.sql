-- Phase 6: creator tooling.
--
-- * admin_day_statuses: lets content:publish see which days are already
--   published, so a day is never unpublished by accident.
-- * admin_preview_shift: simulates a date for a *preview* calendar on the
--   development database by moving every unlock time by the same amount.
--   It refuses any calendar whose id does not end in "-preview", so it can
--   never move a real calendar's unlocks. Recipients cannot call either
--   function (service_role only, used by setup scripts).

create function public.admin_day_statuses(p_calendar_id text)
returns table (day_number int, id text, status text)
language sql stable security definer
set search_path = ''
as $$
  select d.day_number, d.id, d.status from private.days d
  where d.calendar_id = p_calendar_id
  order by d.day_number;
$$;

-- p_simulated_now: the moment the preview should behave as if it were.
-- Each day unlocks at (its real unlock time) - (p_simulated_now - now()).
create function public.admin_preview_shift(p_calendar_id text, p_simulated_now timestamptz)
returns void
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_calendar private.calendars;
begin
  if p_calendar_id !~ '-preview$' then
    raise exception 'not_a_preview_calendar' using errcode = '42501';
  end if;
  select * into v_calendar from private.calendars c where c.id = p_calendar_id;
  if not found then
    raise exception 'calendar_not_found' using errcode = 'P0002';
  end if;
  update private.days d
    set unlock_at = private.compute_unlock_at(v_calendar.year, d.day_number, v_calendar.timezone)
                    - (p_simulated_now - now())
  where d.calendar_id = p_calendar_id;
end;
$$;

revoke execute on function
  public.admin_day_statuses(text),
  public.admin_preview_shift(text, timestamptz)
from public, anon, authenticated, service_role;

grant execute on function
  public.admin_day_statuses(text),
  public.admin_preview_shift(text, timestamptz)
to service_role;
