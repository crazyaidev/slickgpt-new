-- migration: 0003_limits
-- Anyone with an account can write to their own tables, and a full disk stops the app for everybody.
-- So one account can write at most 25 MB a day. Moving a whole browser over is smaller than that.
-- One row can hold 1 MB, a document 5 MB, because a single huge message would make every search slow.
create table public.write_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  bytes   bigint not null,
  primary key (user_id, day)
);
alter table public.write_usage enable row level security;
revoke all on public.write_usage from anon, authenticated;

create function public.limit_writes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_new bigint; v_longest bigint; v_total bigint;
begin
  -- Not counted: the server itself, an account being deleted, and counters that change because something was deleted.
  if auth.uid() is null or pg_trigger_depth() > 1 then return null; end if;
  select coalesce(sum(b), 0), coalesce(max(b), 0) into v_new, v_longest
    from (select octet_length(to_jsonb(n)::text) as b from new_rows n) x;
  if v_longest > tg_argv[0]::bigint then raise exception 'too_long'; end if;
  insert into public.write_usage as w (user_id, day, bytes) values (auth.uid(), current_date, v_new)
  on conflict (user_id, day) do update set bytes = w.bytes + excluded.bytes
  returning w.bytes into v_total;
  if v_total > 25000000 then raise exception 'daily_write_limit'; end if;
  return null;
end $$;
revoke execute on function public.limit_writes() from public, anon, authenticated;

do $$
declare t text; longest integer;
begin
  foreach t in array array['profiles', 'knowledge_bases', 'documents', 'agents', 'chat_sessions', 'messages', 'practice_profiles',
                           'practice_sessions', 'practice_turns', 'practice_lines', 'practice_reports'] loop
    longest := case t when 'documents' then 5000000 else 1000000 end;
    execute format('create trigger limit_insert after insert on public.%I referencing new table as new_rows
                    for each statement execute function public.limit_writes(%s)', t, longest);
    continue when t = 'documents';   -- never edited; deleting a knowledge base unlinks them, which must not count
    execute format('create trigger limit_update after update on public.%I referencing new table as new_rows
                    for each statement execute function public.limit_writes(%s)', t, longest);
  end loop;
end $$;
revoke update on public.documents from authenticated;
