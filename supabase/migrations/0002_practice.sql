-- migration: 0002_practice
-- Clients, episodes and pings are files in the code base, read only by the server.
-- These tables hold one learner's own data. Nothing here earns points, so nothing needs guarding from its owner.
create table public.practice_profiles (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  native_language text,                                   -- tips and hints can be shown in it
  days_a_week     smallint not null default 3 check (days_a_week between 1 and 7),
  swap_uses_mine  boolean not null default true,          -- my own message may appear when the chairs swap
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.practice_lines (                      -- "My lines"
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text            text not null check (char_length(text) between 1 and 300),  -- "Sorry ___, not today. You'll have it ___."
  example         text check (char_length(example) <= 600),                   -- the whole sentence it came from
  move            text not null,                          -- one of the eight moves: say it's late, find out what they need ...
  fits            text not null default 'anyone' check (fits in ('anyone', 'friendly', 'understand')),
  before          text check (char_length(before) <= 600),                    -- what the learner wrote first
  source          text not null check (source in ('story', 'rescue', 'ping', 'real', 'own')),
  status          text not null default 'active' check (status in ('active', 'yours', 'parked')),
  step            smallint not null default 0 check (step between 0 and 3),
  misses          smallint not null default 0,
  due_at          timestamptz not null default now() + interval '2 days',
  worked_with     text[] not null default '{}',
  first_worked_at timestamptz,
  used_for_real   smallint not null default 0,
  created_at      timestamptz not null default now(),
  unique (id, user_id)
);
create unique index one_line_per_text on public.practice_lines (user_id, lower(text));
create index on public.practice_lines (user_id, due_at) where status <> 'parked';

create table public.practice_sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind           text not null check (kind in ('story', 'rescue', 'ping', 'swap', 'winback', 'real')),  -- real: to a real client
  episode_id     text,                                    -- name of the content file; empty for 'real'
  client_id      text,
  line_id        uuid,                                    -- the kept line this one gives a chance to use
  status         text not null default 'active' check (status in ('active', 'done', 'left')),
  opening        text not null default 'first'            -- which version of the first line they got
                 check (opening in ('first', 'warm', 'fine', 'cool', 'gave')),
  draft          text check (char_length(draft) <= 600),  -- typed, but not sent yet
  hunch          text,                                    -- "What's going on with Dan?"
  ending         text check (ending in ('warm', 'fine', 'cool')),
  gave_away      boolean not null default false,          -- free work or a discount
  bad_promise    boolean not null default false,          -- promised something the briefing rules out
  worked         boolean not null default false,          -- it worked, counted before any rewrite
  hints_used     smallint not null default 0 check (hints_used between 0 and 3),  -- 3: a ready-made line
  rewrite        jsonb,                                   -- the line they went back to, and how it had ended before that
  remembers      jsonb not null default '{}'::jsonb,      -- one promise and one personal detail the client may mention
  flip           jsonb,                                   -- the client's side, so the page can be opened again
  versions       jsonb not null default '{}'::jsonb,      -- content, prompt and model used
  local_day      date,                                    -- the learner's own calendar day
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  unique (id, user_id),
  foreign key (line_id, user_id) references public.practice_lines (id, user_id) on delete set null (line_id),
  check (kind = 'real' or episode_id is not null),
  check (status <> 'done' or (finished_at is not null and local_day is not null))
);
create unique index one_open_session_per_episode on public.practice_sessions (user_id, episode_id) where status = 'active';
create index on public.practice_sessions (user_id, finished_at desc);
create index on public.practice_sessions (line_id);

-- One row per exchange. The primary key makes a double click or a network retry harmless:
-- the second insert fails and the server returns the saved answer.
create table public.practice_turns (
  session_id uuid not null,
  user_id    uuid not null default auth.uid(),
  take       smallint not null default 1 check (take in (1, 2)),  -- 2: after going back to change a line
  turn       smallint not null check (turn between 1 and 12),
  learner    text not null check (char_length(learner) between 1 and 600),
  client     jsonb not null,                              -- one to three short messages
  labels     jsonb not null,                              -- see lib/practice/rules.ts
  created_at timestamptz not null default now(),
  primary key (session_id, take, turn),
  foreign key (session_id, user_id) references public.practice_sessions (id, user_id) on delete cascade
);
create index on public.practice_turns (user_id);

-- "That's unfair": holds only what the learner chose to send, so an admin never has to open a chat.
create table public.practice_reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  episode_id text,
  message    text not null check (char_length(message) <= 600),
  client_line text,                                       -- what the client said about it in the flip
  labels     jsonb not null,
  note       text check (char_length(note) <= 500),
  verdict    text check (verdict in ('fair', 'unfair')),  -- yours; empty means not read yet
  created_at timestamptz not null default now()
);
create index on public.practice_reports (user_id);
create index on public.practice_reports (created_at) where verdict is null;

create trigger touch before update on public.practice_profiles
  for each row execute function public.touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array['practice_profiles', 'practice_sessions', 'practice_turns', 'practice_lines', 'practice_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
                    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
-- The verdict is yours. People can send a report or take it back, but not judge it.
revoke insert, update on public.practice_reports from authenticated;
grant insert (episode_id, message, client_line, labels, note) on public.practice_reports to authenticated;

-- For the admin page: practice in numbers, without names. "Week 5" means: finished something 28 days or more after starting.
create function public.admin_practice_numbers()
returns table (practised_this_week bigint, opened_third_chat bigint, still_there_in_week_5 bigint, minutes_per_chat numeric)
language sql stable set search_path = '' as $$
  with s as (select *, min(started_at) over (partition by user_id) as first_at,
                    row_number() over (partition by user_id, kind order by started_at) as nth from public.practice_sessions)
  select count(distinct user_id) filter (where finished_at > now() - interval '7 days'),
         count(distinct user_id) filter (where kind = 'story' and nth = 3),
         count(distinct user_id) filter (where finished_at >= first_at + interval '28 days'),
         round((percentile_cont(0.5) within group (order by extract(epoch from finished_at - started_at) / 60)
                filter (where kind = 'story' and status = 'done'))::numeric, 1)
    from s
$$;
revoke execute on function public.admin_practice_numbers() from public, anon, authenticated;
grant  execute on function public.admin_practice_numbers() to service_role;
