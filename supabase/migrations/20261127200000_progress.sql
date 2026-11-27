-- Phase 3: synchronized progress and the per-session opening introduction.
--
-- * record_progress: atomic, idempotent progress writes. First timestamps win,
--   activity status only moves up (none < skipped < completed), and the same
--   unlock/publish/session rules as get_day apply.
-- * finish_intro: marks the opening introduction done for this login session
--   and, once, for the recipient (so other devices use the short version).
-- * get_calendar_status / get_day additionally report revealed state, the
--   session's pending introduction, and the day's own progress.

alter table private.app_sessions add column intro_done_at timestamptz;

create function private.activity_rank(p_status text)
returns int
language sql immutable
set search_path = ''
as $$
  select case p_status when 'completed' then 2 when 'skipped' then 1 else 0 end;
$$;

create function private.current_provider_session_id()
returns uuid
language plpgsql stable
set search_path = ''
as $$
begin
  return nullif(auth.jwt() ->> 'session_id', '')::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reads (replaced to add progress and introduction state)
-- ---------------------------------------------------------------------------

create or replace function public.get_calendar_status()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
  v_calendar private.calendars;
  v_now timestamptz := now();
begin
  v_recipient := private.require_recipient();
  select * into v_calendar from private.calendars c where c.id = v_recipient.calendar_id;

  return jsonb_build_object(
    'serverNow', v_now,
    'calendar', jsonb_build_object(
      'id', v_calendar.id,
      'year', v_calendar.year,
      'timezone', v_calendar.timezone,
      'settings', v_calendar.settings
    ),
    'firstOpeningDoneAt', v_recipient.first_opening_done_at,
    -- True until this login session has finished or skipped its opening.
    'introPending', exists (
      select 1 from private.app_sessions s
      where s.provider_session_id = private.current_provider_session_id()
        and s.user_id = v_recipient.user_id
        and s.intro_done_at is null
    ),
    'nextUnlockAt', (
      select min(d.unlock_at) from private.days d
      where d.calendar_id = v_calendar.id and d.unlock_at > v_now
    ),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', d.day_number,
        'id', d.id,
        'unlockAt', d.unlock_at,
        'state', case
          when private.day_state(d.unlock_at, d.status, v_now) = 'available' and p.opened_at is not null then 'opened'
          else private.day_state(d.unlock_at, d.status, v_now)
        end,
        'revealed', private.day_state(d.unlock_at, d.status, v_now) = 'available' and p.revealed_at is not null
      ) order by d.day_number)
      from private.days d
      left join private.progress p
        on p.user_id = v_recipient.user_id and p.calendar_id = d.calendar_id and p.day_id = d.id
      where d.calendar_id = v_calendar.id
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.get_day(p_day int)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
  v_day private.days;
  v_state text;
  v_progress private.progress;
begin
  v_recipient := private.require_recipient();
  select * into v_day from private.days d
  where d.calendar_id = v_recipient.calendar_id and d.day_number = p_day;
  if not found then
    raise exception 'day_not_found' using errcode = 'P0002';
  end if;

  v_state := private.day_state(v_day.unlock_at, v_day.status, now());
  if v_state <> 'available' then
    return jsonb_build_object('day', v_day.day_number, 'unlockAt', v_day.unlock_at, 'state', v_state);
  end if;

  select * into v_progress from private.progress p
  where p.user_id = v_recipient.user_id and p.calendar_id = v_day.calendar_id and p.day_id = v_day.id;

  return jsonb_build_object(
    'day', v_day.day_number,
    'id', v_day.id,
    'calendarId', v_day.calendar_id,
    'unlockAt', v_day.unlock_at,
    'state', case when v_progress.opened_at is not null then 'opened' else 'available' end,
    'title', v_day.title,
    'message', v_day.message,
    'media', v_day.media,
    'game', v_day.game,
    'progress', jsonb_build_object(
      'openedAt', v_progress.opened_at,
      'revealedAt', v_progress.revealed_at,
      'activityStatus', coalesce(v_progress.activity_status, 'none')
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Writes
-- ---------------------------------------------------------------------------

-- Record one progress action for an available day. Atomic and idempotent:
-- repeated, concurrent, or stale requests can never erase progress.
--   open     — first drawer opening (counts toward "N of 24 opened")
--   reveal   — the message was shown (also counts as opened)
--   skip     — activity skipped (never downgrades a completion)
--   complete — activity completed, optionally with its output (e.g. a tree)
create function public.record_progress(p_day int, p_action text, p_output jsonb default null)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
  v_day private.days;
  v_status text;
  v_row private.progress;
begin
  v_recipient := private.require_recipient();
  if p_action is null or p_action not in ('open', 'reveal', 'skip', 'complete') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if p_output is not null and (p_action <> 'complete' or octet_length(p_output::text) > 8192) then
    raise exception 'invalid_output' using errcode = '22023';
  end if;

  select * into v_day from private.days d
  where d.calendar_id = v_recipient.calendar_id and d.day_number = p_day;
  if not found then
    raise exception 'day_not_found' using errcode = 'P0002';
  end if;
  if private.day_state(v_day.unlock_at, v_day.status, now()) <> 'available' then
    raise exception 'day_unavailable' using errcode = 'AC403';
  end if;

  v_status := case p_action when 'skip' then 'skipped' when 'complete' then 'completed' else 'none' end;

  insert into private.progress as p
    (user_id, calendar_id, day_id, opened_at, revealed_at, activity_status, activity_output, updated_at)
  values (
    v_recipient.user_id, v_day.calendar_id, v_day.id, now(),
    case when p_action = 'reveal' then now() end,
    v_status, p_output, now()
  )
  on conflict (user_id, calendar_id, day_id) do update set
    opened_at = coalesce(p.opened_at, excluded.opened_at),
    revealed_at = coalesce(p.revealed_at, excluded.revealed_at),
    activity_status = case
      when private.activity_rank(excluded.activity_status) > private.activity_rank(p.activity_status)
        then excluded.activity_status
      else p.activity_status
    end,
    -- Only a (re)completion with output replaces the saved output.
    activity_output = case
      when excluded.activity_status = 'completed' and excluded.activity_output is not null
        then excluded.activity_output
      else p.activity_output
    end,
    updated_at = now()
  returning * into v_row;

  return jsonb_build_object(
    'day', v_day.day_number,
    'openedAt', v_row.opened_at,
    'revealedAt', v_row.revealed_at,
    'activityStatus', v_row.activity_status
  );
end;
$$;

-- The opening introduction was completed or skipped in this login session.
-- Idempotent; the recipient-wide first-opening timestamp is set only once.
create function public.finish_intro()
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
  v_first timestamptz;
begin
  v_recipient := private.require_recipient();
  update private.app_sessions s set intro_done_at = coalesce(s.intro_done_at, now())
  where s.provider_session_id = private.current_provider_session_id() and s.user_id = v_recipient.user_id;
  update private.recipients r set first_opening_done_at = coalesce(r.first_opening_done_at, now())
  where r.user_id = v_recipient.user_id
  returning r.first_opening_done_at into v_first;
  return jsonb_build_object('firstOpeningDoneAt', v_first);
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin (service_role only)
-- ---------------------------------------------------------------------------

-- Linking a recipient to a different calendar starts its first opening afresh.
create or replace function public.admin_link_recipient(p_user_id uuid, p_calendar_id text)
returns void
language sql volatile security definer
set search_path = ''
as $$
  insert into private.recipients as r (user_id, calendar_id) values (p_user_id, p_calendar_id)
  on conflict (user_id) do update
    set calendar_id = excluded.calendar_id,
        first_opening_done_at = case when r.calendar_id = excluded.calendar_id then r.first_opening_done_at end;
$$;

-- Test helper: move one day's unlock LATER than its calendar date (e.g. a few
-- seconds after database time) to exercise the midnight boundary. It refuses
-- to unlock anything earlier than the configured date. Re-publishing the day
-- restores the derived unlock time.
create function public.admin_delay_day_unlock(p_calendar_id text, p_day int, p_unlock_at timestamptz)
returns void
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_calendar private.calendars;
begin
  select * into v_calendar from private.calendars c where c.id = p_calendar_id;
  if not found then
    raise exception 'calendar_not_found' using errcode = 'P0002';
  end if;
  if p_unlock_at < private.compute_unlock_at(v_calendar.year, p_day, v_calendar.timezone) then
    raise exception 'cannot_unlock_early' using errcode = '22023';
  end if;
  update private.days d set unlock_at = p_unlock_at
  where d.calendar_id = p_calendar_id and d.day_number = p_day;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on all functions in schema private from public, anon, authenticated;

revoke execute on function
  public.record_progress(int, text, jsonb),
  public.finish_intro(),
  public.admin_delay_day_unlock(text, int, timestamptz)
from public, anon, authenticated, service_role;

grant execute on function
  public.record_progress(int, text, jsonb),
  public.finish_intro()
to authenticated;

grant execute on function public.admin_delay_day_unlock(text, int, timestamptz) to service_role;
