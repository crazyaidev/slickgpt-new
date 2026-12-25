-- migration: 0001_core
-- Nothing in this schema is open to anyone until a line below says so.
alter default privileges for role postgres in schema public revoke all on tables    from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- One row per account, created automatically at sign-up.
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  display_name       text not null default '' check (char_length(display_name) <= 80),
  time_zone          text not null default 'UTC',
  country            text check (country ~ '^[A-Z]{2}$'),   -- asked once. The server keeps the AI off where OpenAI doesn't allow it
  accepted_at        timestamptz,                          -- when they said: I'm 18 or older and accept the privacy page
  ui_state           jsonb not null default '{}'::jsonb,   -- last open agent and chat
  ai_allowance_cents integer not null default 200 check (ai_allowance_cents >= 0),  -- per month, admin only
  practice_early     boolean not null default false,       -- sees English practice before it opens for everyone, admin only
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
-- Accounts made before this script ran, such as your own.
insert into public.profiles (id, display_name)
  select id, left(coalesce(raw_user_meta_data ->> 'display_name', ''), 80) from auth.users on conflict do nothing;

-- Every function that writes several things calls this first. Then an account that is being deleted waits until the
-- write is done, or the write finds the account gone. Without it, the two can block each other and the deletion fails.
create function public.lock_account() returns void
language sql security definer set search_path = '' as $$
  select 1 from auth.users where id = auth.uid() for key share
$$;

-- AI cost per account and month, in millionths of a dollar.
create table public.ai_usage (
  user_id  uuid not null references auth.users (id) on delete cascade,
  month    date not null,
  micros   bigint  not null default 0,
  requests integer not null default 0,
  primary key (user_id, month)
);
-- One row per AI call, so each call is settled exactly once and you can see what costs money.
create table public.ai_calls (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  month      date not null,
  purpose    text not null,                           -- chat, title, documents, practice
  reserved   bigint not null check (reserved > 0),
  cost       bigint check (cost >= 0),                -- empty until settled
  created_at timestamptz not null default now()
);
create index on public.ai_calls (user_id, created_at);

-- Call BEFORE every AI request, with the most it could cost. Returns the id to settle, or null when it doesn't fit.
-- Check and write are one statement, so many requests fired at the same moment still cannot get past the limit.
-- A blocked account gets null at once.
create function public.ai_reserve(p_user uuid, p_micros bigint, p_purpose text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_month date := date_trunc('month', now() at time zone 'utc')::date; v_call uuid;
begin
  perform 1 from auth.users where id = p_user for key share;   -- like lock_account(), but the server is asking
  if not found then return null; end if;
  insert into public.ai_usage (user_id, month) values (p_user, v_month) on conflict do nothing;
  update public.ai_usage u set micros = u.micros + p_micros, requests = u.requests + 1
    from public.profiles p join auth.users a on a.id = p.id
   where u.user_id = p_user and u.month = v_month and p.id = p_user and p_micros > 0
     and (a.banned_until is null or a.banned_until < now())
     and u.micros + p_micros <= p.ai_allowance_cents * 10000::bigint;
  if not found then return null; end if;
  insert into public.ai_calls (user_id, month, purpose, reserved) values (p_user, v_month, p_purpose, p_micros) returning id into v_call;
  return v_call;
end $$;

-- Call AFTER the request, with what it really cost, also when that is more than was reserved. A second call does nothing.
create function public.ai_settle(p_call uuid, p_cost bigint) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.ai_usage u join public.ai_calls c using (user_id, month) where c.id = p_call for update of u;
  with c as (update public.ai_calls set cost = p_cost where id = p_call and cost is null returning user_id, month, reserved)
  update public.ai_usage u set micros = u.micros - c.reserved + p_cost
    from c where u.user_id = c.user_id and u.month = c.month;
  -- Nothing limits how many questions someone can send that end up costing nothing, so they leave no row.
  delete from public.ai_calls where id = p_call and cost = 0;
end $$;

create table public.knowledge_bases (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);

create table public.documents (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  knowledge_base_id uuid,
  source            text not null,
  source_type       text not null check (source_type in ('url', 'file')),
  content           text not null,
  created_at        timestamptz not null default now(),
  foreign key (knowledge_base_id, user_id)
    references public.knowledge_bases (id, user_id) on delete set null (knowledge_base_id)
);

create table public.agents (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name               text not null check (char_length(name) between 1 and 200),
  model              text not null,
  system_prompt      text not null,
  knowledge_base_id  uuid,
  enable_file_upload boolean not null default false,
  enable_web_search  boolean not null default false,
  temperature        numeric(3,2) not null default 0.7 check (temperature between 0 and 2),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (id, user_id),
  foreign key (knowledge_base_id, user_id)
    references public.knowledge_bases (id, user_id) on delete set null (knowledge_base_id)
);

create table public.chat_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  agent_id          uuid not null,
  title             text not null default 'New Chat',
  message_count     integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (id, user_id),
  foreign key (agent_id, user_id) references public.agents (id, user_id) on delete cascade
);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chat_id         uuid not null,
  position        integer not null check (position >= 0),
  role            text not null check (role in ('user', 'assistant', 'system')),
  content         text not null default '',
  web_search_used boolean not null default false,
  cut_off         boolean not null default false,          -- the answer stopped before it was finished
  citations       jsonb,
  sources         jsonb,
  created_at      timestamptz not null default now(),
  unique (chat_id, position),
  foreign key (chat_id, user_id) references public.chat_sessions (id, user_id) on delete cascade
);

create index on public.agents (user_id, created_at);
create index on public.knowledge_bases (user_id);
create index on public.documents (user_id, created_at desc);
create index on public.chat_sessions (user_id, updated_at desc);
create index on public.chat_sessions (agent_id, user_id);
create index on public.messages (user_id);

create trigger touch before update on public.profiles        for each row execute function public.touch_updated_at();
create trigger touch before update on public.agents          for each row execute function public.touch_updated_at();
create trigger touch before update on public.knowledge_bases for each row execute function public.touch_updated_at();

-- Keeps the chat list correct (order and "12 messages") without loading every message.
-- "security definer" is needed: when an account is deleted, this runs as Supabase's sign-in service,
-- which has no rights on these tables. Without it, no account can be deleted.
create function public.sync_chat_after_messages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.chat_sessions c
       set message_count = c.message_count + n.added, updated_at = greatest(c.updated_at, n.last_at)
      from (select chat_id, count(*)::int as added, max(created_at) as last_at from new_rows group by chat_id) n
     where c.id = n.chat_id;
  else
    update public.chat_sessions c
       set message_count = greatest(c.message_count - o.removed, 0), updated_at = now()
      from (select chat_id, count(*)::int as removed from old_rows group by chat_id) o
     where c.id = o.chat_id;
  end if;
  return null;
end $$;
create trigger messages_added   after insert on public.messages referencing new table as new_rows
  for each statement execute function public.sync_chat_after_messages();
create trigger messages_removed after delete on public.messages referencing old table as old_rows
  for each statement execute function public.sync_chat_after_messages();

-- A new chat with its first messages, all or nothing. The order of the list becomes the order in the chat.
-- Also used to move old chats out of the browser: a chat that is already there is left alone (returns false).
create function public.create_chat(p_chat jsonb, p_messages jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform public.lock_account();
  insert into public.chat_sessions (id, agent_id, title, created_at, updated_at)
  select c.id, c.agent_id, coalesce(c.title, 'New Chat'),
         least(coalesce(c.created_at, now()), now()), least(coalesce(c.updated_at, now()), now())
    from jsonb_to_record(p_chat) as c (id uuid, agent_id uuid, title text, created_at timestamptz, updated_at timestamptz)
  on conflict do nothing;
  if not found then return false; end if;
  insert into public.messages (id, chat_id, position, role, content, web_search_used, cut_off, citations, sources, created_at)
  select coalesce(m.id, gen_random_uuid()), (p_chat ->> 'id')::uuid, m.n - 1, m.role, m.content,
         coalesce(m.web_search_used, false), coalesce(m.cut_off, false), m.citations, m.sources,
         least(coalesce(m.created_at, now()), now())
    from rows from (jsonb_to_recordset(p_messages) as (id uuid, role text, content text, web_search_used boolean,
                    cut_off boolean, citations jsonb, sources jsonb, created_at timestamptz)) with ordinality
         as m (id, role, content, web_search_used, cut_off, citations, sources, created_at, n);
  return true;
end $$;

-- Deletes a message and everything after it. p_last is the last message this person sees. If the chat has gone on
-- somewhere else, such as on their phone, nothing is deleted: they would lose messages they have never seen.
create function public.cut_chat(p_chat uuid, p_from uuid, p_last uuid) returns void
language plpgsql set search_path = '' as $$
declare v_from integer; v_last uuid;
begin
  perform public.lock_account();
  perform 1 from public.chat_sessions where id = p_chat for update;
  select position into v_from from public.messages where chat_id = p_chat and id = p_from;
  select id into v_last from public.messages where chat_id = p_chat order by position desc limit 1;
  if v_from is null or v_last is distinct from p_last then raise exception 'chat has changed'; end if;
  delete from public.messages where chat_id = p_chat and position >= v_from;
end $$;

-- Every later message. Locks the chat first, so two messages sent at the same moment can't get the same place.
-- p_replaces: someone edited that message. It and everything after it are replaced in one step, see cut_chat().
-- p_answers: this is the AI's answer to that message, and goes right behind it. Returns null, and saves nothing, if the
-- question was edited or deleted in the meantime. An edited message always gets a new id.
-- A message without "content" is refused.
create function public.add_message(p_chat uuid, p_message jsonb, p_replaces uuid default null, p_last uuid default null,
                                   p_answers uuid default null)
returns integer language plpgsql set search_path = '' as $$
declare v_position integer;
begin
  perform public.lock_account();
  perform 1 from public.chat_sessions where id = p_chat for update;
  if not found then raise exception 'chat not found'; end if;
  if p_answers is not null then
    select position + 1 into v_position from public.messages where chat_id = p_chat and id = p_answers;
    if not found then return null; end if;
  else
    if p_replaces is not null then perform public.cut_chat(p_chat, p_replaces, p_last); end if;
    -- Behind a question without an answer, one place stays free: the answer may still be on its way.
    select position + case role when 'user' then 2 else 1 end into v_position
      from public.messages where chat_id = p_chat order by position desc limit 1;
  end if;
  v_position := coalesce(v_position, 0);
  insert into public.messages (id, chat_id, position, role, content, web_search_used, cut_off, citations, sources)
  select coalesce(m.id, gen_random_uuid()), p_chat, v_position, m.role, m.content,
         coalesce(m.web_search_used, false), coalesce(m.cut_off, false), m.citations, m.sources
    from jsonb_to_record(p_message) as m (id uuid, role text, content text, web_search_used boolean, cut_off boolean,
                                          citations jsonb, sources jsonb);
  return v_position;
end $$;

-- Sidebar search looks inside messages, which the browser no longer holds in full.
-- Only the first 200 letters count: a very long search text could keep the whole database busy, even past its time limit.
create function public.search_chats(p_agent_id uuid, p_query text) returns setof uuid
language sql stable set search_path = '' as $$
  select c.id from public.chat_sessions c
  where c.agent_id = p_agent_id
    and (strpos(lower(c.title), lower(left(p_query, 200))) > 0
      or exists (select 1 from public.messages m
                 where m.chat_id = c.id and strpos(lower(m.content), lower(left(p_query, 200))) > 0))
$$;

-- Access: start from nothing, then open only what each role needs.
do $$
declare t text;
begin
  foreach t in array array['profiles','ai_usage','ai_calls','knowledge_bases','documents','agents','chat_sessions','messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
  foreach t in array array['knowledge_bases','documents','agents','chat_sessions','messages'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
                    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

grant select on public.profiles to authenticated;
grant update (display_name, time_zone, country, accepted_at, ui_state) on public.profiles to authenticated;
create policy "read own profile"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "update own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select on public.ai_usage to authenticated;
create policy "read own usage" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

revoke execute on function public.handle_new_user(), public.touch_updated_at(), public.sync_chat_after_messages()
  from public, anon, authenticated;
revoke execute on function public.ai_reserve(uuid, bigint, text), public.ai_settle(uuid, bigint) from public, anon, authenticated;
grant  execute on function public.ai_reserve(uuid, bigint, text), public.ai_settle(uuid, bigint) to service_role;
revoke execute on function public.lock_account(), public.search_chats(uuid, text), public.create_chat(jsonb, jsonb),
  public.cut_chat(uuid, uuid, uuid), public.add_message(uuid, jsonb, uuid, uuid, uuid) from public, anon;
grant  execute on function public.lock_account(), public.search_chats(uuid, text), public.create_chat(jsonb, jsonb),
  public.cut_chat(uuid, uuid, uuid), public.add_message(uuid, jsonb, uuid, uuid, uuid) to authenticated;

-- For the admin page. Shows accounts only, never chats or practice.
-- Names count in the search too, but everyone chooses their own name. So the exact email address comes first.
create function public.admin_list_users(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns table (id uuid, email text, display_name text, role text, created_at timestamptz, last_sign_in_at timestamptz,
               banned_until timestamptz, ai_allowance_cents integer, practice_early boolean, ai_used_micros bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, p.display_name, coalesce(u.raw_app_meta_data ->> 'role', 'user'),
         u.created_at, u.last_sign_in_at, u.banned_until, p.ai_allowance_cents, p.practice_early, coalesce(a.micros, 0), count(*) over ()
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.ai_usage a on a.user_id = u.id and a.month = date_trunc('month', now() at time zone 'utc')::date
   where p_search = '' or strpos(lower(u.email), lower(p_search)) > 0
      or strpos(lower(p.display_name), lower(p_search)) > 0
   order by lower(u.email) = lower(p_search) desc, u.created_at desc limit least(p_limit, 200) offset p_offset
$$;
revoke execute on function public.admin_list_users(text, integer, integer) from public, anon, authenticated;
grant  execute on function public.admin_list_users(text, integer, integer) to service_role;

-- Blocking works at once. Without this, a blocked account keeps access to its own rows until its pass runs out, up to an hour.
-- Supabase's data API runs this check before every request.
create function public.refuse_blocked() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = auth.uid() and banned_until > now()) then
    raise insufficient_privilege using message = 'blocked';
  end if;
end $$;
revoke execute on function public.refuse_blocked() from public;
grant  execute on function public.refuse_blocked() to anon, authenticated, service_role;
alter role authenticator set pgrst.db_pre_request = 'public.refuse_blocked';
notify pgrst, 'reload config';
