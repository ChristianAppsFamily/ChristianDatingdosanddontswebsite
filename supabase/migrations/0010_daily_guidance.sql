-- Apply with production approval after the existing Daily Word and Journal schema.
begin;

-- Both cards go live together. An optional stage pair overrides the day's general pair.
create table public.daily_guidance (
  id uuid primary key default gen_random_uuid(),
  publish_on date not null,
  stage text check (stage in ('seeking', 'dating', 'engaged', 'starting')),
  do_headline text not null check (char_length(btrim(do_headline)) between 1 and 120),
  do_guidance text not null check (char_length(btrim(do_guidance)) between 1 and 400),
  do_scripture text not null check (char_length(btrim(do_scripture)) between 1 and 100),
  dont_headline text not null check (char_length(btrim(dont_headline)) between 1 and 120),
  dont_guidance text not null check (char_length(btrim(dont_guidance)) between 1 and 400),
  dont_scripture text not null check (char_length(btrim(dont_scripture)) between 1 and 100),
  unique nulls not distinct (publish_on, stage)
);

alter table public.daily_guidance enable row level security;
revoke all on public.daily_guidance from public, anon, authenticated;
grant select on public.daily_guidance to authenticated;
grant select, insert, update, delete on public.daily_guidance to service_role;

create policy daily_guidance_published on public.daily_guidance
  for select to authenticated
  using (
    publish_on <= (now() at time zone 'UTC')::date
    and (stage is null or stage = (select u.stage from public.users u where u.id = (select auth.uid())))
  );

-- This remains the same RPC used by older builds. Use the member's stage and
-- only the requested published week, with Monday as the UTC week boundary.
create or replace function public.get_weekly_prompt(p_date date)
returns setof public.weekly_prompts
language sql stable security definer set search_path = ''
as $$
  with publishing_day as (
    select least(p_date, (now() at time zone 'UTC')::date) as day
  )
  select q.*
  from publishing_day d
  join public.users u on u.id = (select auth.uid())
  join public.weekly_prompts q on q.stage = u.stage
  where p_date is not null
    and q.week_start between date_trunc('week', d.day::timestamp)::date and d.day
  order by q.week_start desc
  limit 1;
$$;

revoke all on function public.get_weekly_prompt(date) from public, anon, authenticated;
grant execute on function public.get_weekly_prompt(date) to authenticated;

notify pgrst, 'reload schema';
commit;
