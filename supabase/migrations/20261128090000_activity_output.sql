-- Phase 5: return a day's saved activity output (the final tree decoration)
-- with its progress, so a replay or a second device starts from it.
-- Same access rules as before: only available days return content.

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
      'activityStatus', coalesce(v_progress.activity_status, 'none'),
      'activityOutput', v_progress.activity_output
    )
  );
end;
$$;

-- create or replace keeps the existing grants (authenticated only).
