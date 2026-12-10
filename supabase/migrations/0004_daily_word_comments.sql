-- DRAFT — do not apply to production without explicit approval.
--
-- Daily Word comments reuse community_posts (no duplicate comment system).
-- Free members may insert a top-level post only when:
--   category = 'word' AND daily_word_id references a published daily_words row.
-- Replies and reactions remain Pro-only (policies from 0002 unchanged).
-- The same row appears under Daily Word and in The Table's Daily Word filter.

begin;

alter table public.community_posts
  add column if not exists daily_word_id uuid references public.daily_words (id) on delete set null;

create index if not exists community_posts_daily_word_id_idx
  on public.community_posts (daily_word_id, created_at desc)
  where daily_word_id is not null;

-- If a Daily Word id is set, the category must be word.
alter table public.community_posts
  drop constraint if exists community_posts_daily_word_category_check;
alter table public.community_posts
  add constraint community_posts_daily_word_category_check
  check (daily_word_id is null or category = 'word');

-- Free: top-level Daily Word comment. Pro: any Table post.
drop policy if exists posts_insert_own on public.community_posts;
create policy posts_insert_own on public.community_posts
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      public.is_pro()
      or (
        category = 'word'
        and daily_word_id is not null
        and exists (
          select 1
          from public.daily_words as w
          where w.id = daily_word_id
            and w.date <= (timezone('utc', now()))::date
        )
      )
    )
  );

-- Updates stay Pro-only (free members cannot edit Table posts).
drop policy if exists posts_update_own on public.community_posts;
create policy posts_update_own on public.community_posts
  for update to authenticated
  using (auth.uid() = user_id and public.is_pro())
  with check (auth.uid() = user_id and public.is_pro());

-- Allow clients to send daily_word_id on insert.
grant insert (user_id, name, location, stage, category, body, daily_word_id)
  on public.community_posts to authenticated;

commit;
