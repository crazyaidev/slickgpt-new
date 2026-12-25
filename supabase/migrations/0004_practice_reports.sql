-- migration: 0004_practice_reports
-- For the admin page "Practice reports": numbers that mean what they say, and nobody can flood the page.

-- A third story means three different ones. Admins who only try the game don't count. A story is finished once the
-- screen has turned around, also while its second try is still open.
create or replace function public.admin_practice_numbers()
returns table (practised_this_week bigint, opened_third_chat bigint, still_there_in_week_5 bigint, minutes_per_chat numeric)
language sql stable security definer set search_path = '' as $$
  with s as (
    select p.user_id, p.kind, p.episode_id, p.started_at, p.finished_at,
           min(p.started_at) over (partition by p.user_id) as first_at
      from public.practice_sessions p
      join auth.users u on u.id = p.user_id
     where u.raw_app_meta_data ->> 'role' is distinct from 'admin'
  ), stories as (
    select count(distinct episode_id) as n from s where kind = 'story' group by user_id
  )
  select count(distinct user_id) filter (where finished_at > now() - interval '7 days'),
         (select count(*) from stories where n >= 3),
         count(distinct user_id) filter (where finished_at >= first_at + interval '28 days'),
         round((percentile_cont(0.5) within group (order by extract(epoch from finished_at - started_at) / 60)
                filter (where kind = 'story' and finished_at is not null))::numeric, 1)
    from s
$$;
revoke execute on function public.admin_practice_numbers() from public, anon, authenticated;
grant  execute on function public.admin_practice_numbers() to service_role;

-- At most 20 reports per person and day, and none longer than what the app sends.
alter table public.practice_reports
  add constraint short_client_line check (char_length(client_line) <= 2000),
  add constraint short_labels check (octet_length(labels::text) <= 4000);

create function public.limit_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.practice_reports
       where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too_many_reports';
  end if;
  return new;
end $$;
revoke execute on function public.limit_reports() from public, anon, authenticated;
create trigger limit_reports before insert on public.practice_reports
  for each row execute function public.limit_reports();
