-- Advent calendar core: private content, progress, application sessions,
-- login throttling, day-lock enforcement, and private media access.
--
-- Security model
-- * All tables live in the `private` schema, which the Data API does not expose
--   and which anon/authenticated have no privileges on. RLS is enabled with no
--   policies as a second barrier.
-- * The recipient's server-side requests call SECURITY DEFINER functions in
--   `public` with the recipient's JWT. Every function re-checks the application
--   session and compares unlock times against database time (now()).
-- * Admin functions (content import, recipient setup) are executable only by
--   service_role and are used by setup scripts, never by request handlers.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table private.calendars (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  year int not null check (year between 2024 and 2100),
  timezone text not null,
  -- Validated, non-secret display settings: title, names, language, appearance, text.
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table private.days (
  calendar_id text not null references private.calendars (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  day_number int not null check (day_number between 1 and 24),
  -- Derived from calendar year + timezone; midnight local time on December <day_number>.
  unlock_at timestamptz not null,
  status text not null check (status in ('draft', 'ready')),
  title text,
  message text not null default '',
  media jsonb,
  game jsonb,
  updated_at timestamptz not null default now(),
  primary key (calendar_id, id),
  unique (calendar_id, day_number)
);

create table private.recipients (
  user_id uuid primary key references auth.users (id) on delete cascade,
  calendar_id text not null references private.calendars (id) on delete cascade,
  first_opening_done_at timestamptz
);

create table private.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  calendar_id text not null,
  day_id text not null,
  opened_at timestamptz,
  revealed_at timestamptz,
  activity_status text not null default 'none' check (activity_status in ('none', 'skipped', 'completed')),
  activity_output jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, calendar_id, day_id),
  foreign key (calendar_id, day_id) references private.days (calendar_id, id) on delete cascade
);

create table private.app_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The Supabase Auth session id (JWT claim `session_id`); stable across token refreshes.
  provider_session_id uuid not null unique,
  created_at timestamptz not null default now(),
  -- Absolute deadline: never extended by refresh.
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index app_sessions_user_idx on private.app_sessions (user_id);

create table private.login_attempts (
  id uuid primary key default gen_random_uuid(),
  -- SHA-256 of the client IP; the raw IP is never stored.
  client_key text not null check (client_key ~ '^[0-9a-f]{64}$'),
  attempted_at timestamptz not null default now()
);
create index login_attempts_key_idx on private.login_attempts (client_key, attempted_at desc);

alter table private.calendars enable row level security;
alter table private.days enable row level security;
alter table private.recipients enable row level security;
alter table private.progress enable row level security;
alter table private.app_sessions enable row level security;
alter table private.login_attempts enable row level security;

-- ---------------------------------------------------------------------------
-- Pure helpers (private)
-- ---------------------------------------------------------------------------

create function private.compute_unlock_at(p_year int, p_day int, p_timezone text)
returns timestamptz
language sql stable
set search_path = ''
as $$
  select make_timestamptz(p_year, 12, p_day, 0, 0, 0, p_timezone);
$$;

-- locked: before unlock time. waiting: unlock time passed but not published.
-- available: unlocked and published.
create function private.day_state(p_unlock_at timestamptz, p_status text, p_now timestamptz)
returns text
language sql immutable
set search_path = ''
as $$
  select case
    when p_now < p_unlock_at then 'locked'
    when p_status <> 'ready' then 'waiting'
    else 'available'
  end;
$$;

-- The recipient row for the caller's JWT, only if its application session is
-- valid (exists, not revoked, not expired). Null otherwise.
create function private.session_recipient()
returns private.recipients
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_sid uuid;
  v_recipient private.recipients;
begin
  if auth.uid() is null then
    return null;
  end if;
  begin
    v_sid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  exception when invalid_text_representation then
    return null;
  end;
  if v_sid is null then
    return null;
  end if;
  if not exists (
    select 1 from private.app_sessions s
    where s.provider_session_id = v_sid
      and s.user_id = auth.uid()
      and s.revoked_at is null
      and s.expires_at > now()
  ) then
    return null;
  end if;
  select * into v_recipient from private.recipients r where r.user_id = auth.uid();
  if not found then
    return null;
  end if;
  return v_recipient;
end;
$$;

create function private.require_recipient()
returns private.recipients
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
begin
  v_recipient := private.session_recipient();
  if v_recipient.user_id is null then
    raise exception 'session_invalid' using errcode = '28000';
  end if;
  return v_recipient;
end;
$$;

-- ---------------------------------------------------------------------------
-- Recipient functions (authenticated)
-- ---------------------------------------------------------------------------

-- Register the caller's freshly signed-in Supabase session as an application
-- session with a fixed seven-day deadline. Idempotent and never extends.
create function public.app_session_start()
returns timestamptz
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_sid uuid;
  v_expires timestamptz;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from private.recipients r where r.user_id = auth.uid()) then
    raise exception 'not_recipient' using errcode = '42501';
  end if;
  v_sid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  if v_sid is null then
    raise exception 'no_session' using errcode = '28000';
  end if;
  insert into private.app_sessions (user_id, provider_session_id, expires_at)
  values (auth.uid(), v_sid, now() + interval '7 days')
  on conflict (provider_session_id) do nothing;
  select s.expires_at into v_expires
  from private.app_sessions s
  where s.provider_session_id = v_sid and s.user_id = auth.uid();
  if v_expires is null then
    raise exception 'session_conflict' using errcode = '28000';
  end if;
  return v_expires;
end;
$$;

-- Revoke the caller's current application session, or all of them.
create function public.app_session_end(p_everywhere boolean default false)
returns void
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_sid uuid;
begin
  if auth.uid() is null then
    return;
  end if;
  if p_everywhere then
    update private.app_sessions set revoked_at = now()
    where user_id = auth.uid() and revoked_at is null;
  else
    v_sid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
    update private.app_sessions set revoked_at = now()
    where user_id = auth.uid() and provider_session_id = v_sid and revoked_at is null;
  end if;
end;
$$;

-- Non-spoiling calendar metadata: day numbers, unlock times, and states only.
create function public.get_calendar_status()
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
        end
      ) order by d.day_number)
      from private.days d
      left join private.progress p
        on p.user_id = v_recipient.user_id and p.calendar_id = d.calendar_id and p.day_id = d.id
      where d.calendar_id = v_calendar.id
    ), '[]'::jsonb)
  );
end;
$$;

-- One day's content, only if it is unlocked (database time) and published.
-- Otherwise only the number, unlock time, and state are returned.
create function public.get_day(p_day int)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
  v_day private.days;
  v_state text;
  v_opened timestamptz;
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

  select p.opened_at into v_opened from private.progress p
  where p.user_id = v_recipient.user_id and p.calendar_id = v_day.calendar_id and p.day_id = v_day.id;

  return jsonb_build_object(
    'day', v_day.day_number,
    'id', v_day.id,
    'calendarId', v_day.calendar_id,
    'unlockAt', v_day.unlock_at,
    'state', case when v_opened is not null then 'opened' else 'available' end,
    'title', v_day.title,
    'message', v_day.message,
    'media', v_day.media,
    'game', v_day.game
  );
end;
$$;

-- Storage policy helper: media path is <calendar_id>/<day_id>/<file>.
-- True only for the caller's calendar and an available day.
create function public.can_read_media(p_name text)
returns boolean
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_recipient private.recipients;
  v_parts text[];
begin
  v_recipient := private.session_recipient();
  if v_recipient.user_id is null then
    return false;
  end if;
  v_parts := string_to_array(p_name, '/');
  if array_length(v_parts, 1) <> 3 or v_parts[1] <> v_recipient.calendar_id then
    return false;
  end if;
  return exists (
    select 1 from private.days d
    where d.calendar_id = v_parts[1]
      and d.id = v_parts[2]
      and private.day_state(d.unlock_at, d.status, now()) = 'available'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Login throttling (anon; called by the server before signing in)
-- ---------------------------------------------------------------------------

-- Reserve a login attempt. Returns an attempt id, or null when the client has
-- reached 5 attempts in 15 minutes. Successful logins clear their attempt, so
-- only failures (and in-flight attempts) count.
create function public.login_attempt_begin(p_client_key text)
returns uuid
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_client_key !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_client_key' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_client_key, 0));
  delete from private.login_attempts where attempted_at < now() - interval '1 day';
  if (
    select count(*) from private.login_attempts a
    where a.client_key = p_client_key and a.attempted_at > now() - interval '15 minutes'
  ) >= 5 then
    return null;
  end if;
  insert into private.login_attempts (client_key) values (p_client_key) returning id into v_id;
  return v_id;
end;
$$;

create function public.login_attempt_succeeded(p_attempt_id uuid)
returns void
language sql volatile security definer
set search_path = ''
as $$
  delete from private.login_attempts where id = p_attempt_id;
$$;

-- ---------------------------------------------------------------------------
-- Private media bucket
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('calendar-media', 'calendar-media', false)
on conflict (id) do update set public = false;

create policy "recipient reads available day media"
on storage.objects for select to authenticated
using (bucket_id = 'calendar-media' and public.can_read_media(name));

-- ---------------------------------------------------------------------------
-- Admin functions (service_role only; setup and import scripts)
-- ---------------------------------------------------------------------------

create function public.admin_upsert_calendar(p_id text, p_year int, p_timezone text, p_settings jsonb)
returns void
language plpgsql volatile security definer
set search_path = ''
as $$
begin
  perform make_timestamptz(p_year, 12, 1, 0, 0, 0, p_timezone); -- rejects unknown timezones
  insert into private.calendars (id, year, timezone, settings, updated_at)
  values (p_id, p_year, p_timezone, p_settings, now())
  on conflict (id) do update
    set year = excluded.year, timezone = excluded.timezone,
        settings = excluded.settings, updated_at = now();
  update private.days d
    set unlock_at = private.compute_unlock_at(p_year, d.day_number, p_timezone)
  where d.calendar_id = p_id;
end;
$$;

-- Upsert one day by stable id. Never touches progress.
create function public.admin_upsert_day(
  p_calendar_id text, p_id text, p_day int, p_status text,
  p_title text, p_message text, p_media jsonb, p_game jsonb
)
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
  insert into private.days (calendar_id, id, day_number, unlock_at, status, title, message, media, game, updated_at)
  values (
    p_calendar_id, p_id, p_day,
    private.compute_unlock_at(v_calendar.year, p_day, v_calendar.timezone),
    p_status, p_title, coalesce(p_message, ''), p_media, p_game, now()
  )
  on conflict (calendar_id, id) do update
    set day_number = excluded.day_number, unlock_at = excluded.unlock_at,
        status = excluded.status, title = excluded.title, message = excluded.message,
        media = excluded.media, game = excluded.game, updated_at = now();
end;
$$;

create function public.admin_link_recipient(p_user_id uuid, p_calendar_id text)
returns void
language sql volatile security definer
set search_path = ''
as $$
  insert into private.recipients (user_id, calendar_id) values (p_user_id, p_calendar_id)
  on conflict (user_id) do update set calendar_id = excluded.calendar_id;
$$;

create function public.admin_revoke_sessions(p_user_id uuid)
returns void
language sql volatile security definer
set search_path = ''
as $$
  update private.app_sessions set revoked_at = now()
  where user_id = p_user_id and revoked_at is null;
$$;

-- Shortens (never extends) a user's sessions; used to test expiry handling.
create function public.admin_expire_sessions(p_user_id uuid)
returns void
language sql volatile security definer
set search_path = ''
as $$
  update private.app_sessions set expires_at = least(expires_at, now() - interval '1 second')
  where user_id = p_user_id;
$$;

create function public.admin_delete_calendar(p_id text)
returns void
language sql volatile security definer
set search_path = ''
as $$
  delete from private.calendars where id = p_id;
$$;

-- Pure, data-free helpers exposed to service_role for boundary tests.
create function public.admin_compute_unlock_at(p_year int, p_day int, p_timezone text)
returns timestamptz
language sql stable security definer
set search_path = ''
as $$
  select private.compute_unlock_at(p_year, p_day, p_timezone);
$$;

create function public.admin_day_state(p_unlock_at timestamptz, p_status text, p_now timestamptz)
returns text
language sql immutable security definer
set search_path = ''
as $$
  select private.day_state(p_unlock_at, p_status, p_now);
$$;

-- ---------------------------------------------------------------------------
-- Privileges: deny by default, then grant exactly what each role needs.
-- ---------------------------------------------------------------------------

revoke all on all functions in schema private from public, anon, authenticated;

revoke execute on function
  public.app_session_start(),
  public.app_session_end(boolean),
  public.get_calendar_status(),
  public.get_day(int),
  public.can_read_media(text),
  public.login_attempt_begin(text),
  public.login_attempt_succeeded(uuid),
  public.admin_upsert_calendar(text, int, text, jsonb),
  public.admin_upsert_day(text, text, int, text, text, text, jsonb, jsonb),
  public.admin_link_recipient(uuid, text),
  public.admin_revoke_sessions(uuid),
  public.admin_expire_sessions(uuid),
  public.admin_delete_calendar(text),
  public.admin_compute_unlock_at(int, int, text),
  public.admin_day_state(timestamptz, text, timestamptz)
from public, anon, authenticated, service_role;

grant execute on function
  public.app_session_start(),
  public.app_session_end(boolean),
  public.get_calendar_status(),
  public.get_day(int),
  public.can_read_media(text)
to authenticated;

grant execute on function
  public.login_attempt_begin(text),
  public.login_attempt_succeeded(uuid)
to anon;

grant execute on function
  public.admin_upsert_calendar(text, int, text, jsonb),
  public.admin_upsert_day(text, text, int, text, text, text, jsonb, jsonb),
  public.admin_link_recipient(uuid, text),
  public.admin_revoke_sessions(uuid),
  public.admin_expire_sessions(uuid),
  public.admin_delete_calendar(text),
  public.admin_compute_unlock_at(int, int, text),
  public.admin_day_state(timestamptz, text, timestamptz)
to service_role;
