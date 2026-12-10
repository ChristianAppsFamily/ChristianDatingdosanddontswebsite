-- DRAFT — do not apply to production without explicit approval.
--
-- Cloud Library + Journal for website, iOS, and Android.
-- Table names match the mobile client: saved_words, weekly_prompts, reflections.
-- Unsaving a Daily Word must not delete journal entries (no FK cascade from saved_words).

begin;

-- ───────────────────── Saved Daily Words ─────────────────────
create table if not exists public.saved_words (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.daily_words (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.saved_words enable row level security;

revoke all on public.saved_words from public, anon, authenticated;
grant select, insert, delete on public.saved_words to authenticated;

drop policy if exists saved_words_own on public.saved_words;
create policy saved_words_own on public.saved_words
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ───────────────────── Weekly prompts ─────────────────────
create table if not exists public.weekly_prompts (
  id uuid primary key default gen_random_uuid(),
  week_start date not null,
  stage text not null check (stage in ('seeking', 'dating', 'engaged', 'starting')),
  question text not null,
  created_at timestamptz not null default now(),
  unique (week_start, stage)
);

alter table public.weekly_prompts enable row level security;

revoke all on public.weekly_prompts from public, anon, authenticated;
grant select on public.weekly_prompts to authenticated;

drop policy if exists weekly_prompts_read on public.weekly_prompts;
create policy weekly_prompts_read on public.weekly_prompts
  for select to authenticated using (true);

create or replace function public.get_weekly_prompt(p_date date)
returns setof public.weekly_prompts
language sql
stable
security definer
set search_path = public
as $$
  select q.*
  from public.weekly_prompts as q
  where q.week_start <= least(p_date, (timezone('utc', now()))::date + 1)
    and q.stage = coalesce(
      (select u.stage from public.users as u where u.id = auth.uid()),
      'seeking'
    )
  order by q.week_start desc
  limit 1;
$$;

revoke all on function public.get_weekly_prompt(date) from public, anon;
grant execute on function public.get_weekly_prompt(date) to authenticated;

-- Seed this week's prompts for each stage (safe to re-run).
insert into public.weekly_prompts (week_start, stage, question) values
  (date_trunc('week', current_date)::date, 'seeking', 'What would it look like to wait well this week?'),
  (date_trunc('week', current_date)::date, 'dating', 'Where is God inviting more honesty in your relationship?'),
  (date_trunc('week', current_date)::date, 'engaged', 'What do you want your marriage to be known for?'),
  (date_trunc('week', current_date)::date, 'starting', 'What has God restored in you that you didn''t expect?')
on conflict (week_start, stage) do nothing;

-- ───────────────────── Journal entries (reflections) ─────────────────────
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prompt_id uuid references public.weekly_prompts (id) on delete set null,
  daily_word_id uuid references public.daily_words (id) on delete set null,
  prompt_text text not null,
  body text not null check (char_length(body) between 1 and 20000),
  entry_date date not null default (timezone('utc', now()))::date,
  source text not null default 'weekly' check (source in ('daily_word', 'weekly')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reflections_user_idx
  on public.reflections (user_id, created_at desc);

create index if not exists reflections_daily_word_idx
  on public.reflections (daily_word_id, created_at desc)
  where daily_word_id is not null;

alter table public.reflections enable row level security;

revoke all on public.reflections from public, anon, authenticated;
grant select, delete on public.reflections to authenticated;
grant insert (prompt_id, daily_word_id, prompt_text, body, entry_date, source) on public.reflections to authenticated;
grant update (body, prompt_text, updated_at) on public.reflections to authenticated;

-- Owner-only journal access for every signed-in member (journaling is free).
drop policy if exists reflections_select_own on public.reflections;
create policy reflections_select_own on public.reflections
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists reflections_insert_pro on public.reflections;
drop policy if exists reflections_insert_own on public.reflections;
create policy reflections_insert_own on public.reflections
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists reflections_update_pro on public.reflections;
drop policy if exists reflections_update_own on public.reflections;
create policy reflections_update_own on public.reflections
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists reflections_delete_own on public.reflections;
create policy reflections_delete_own on public.reflections
  for delete to authenticated
  using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';

commit;
