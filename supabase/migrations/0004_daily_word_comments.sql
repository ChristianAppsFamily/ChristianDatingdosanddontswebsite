-- DRAFT — do not apply to production without explicit approval.
--
-- Daily Word comments reuse community_posts (no duplicate comment system).
-- Free members may insert a top-level post only when:
--   category = 'word' AND daily_word_id references a published daily_words row.
-- category = 'word' alone (no daily_word_id) is NOT a free path — that would
-- bypass Table Pro gating via the API. Replies/reactions stay Pro-only (0002).
-- The same linked row appears under Daily Word and in The Table's Daily Word filter.

begin;

alter table public.community_posts
  add column if not exists daily_word_id uuid references public.daily_words (id) on delete set null;

create index if not exists community_posts_daily_word_id_idx
  on public.community_posts (daily_word_id, created_at desc)
  where daily_word_id is not null;

-- Linked comments must be category word. Unlinked word posts stay Pro-only via RLS/trigger.
alter table public.community_posts
  drop constraint if exists community_posts_daily_word_category_check;
alter table public.community_posts
  add constraint community_posts_daily_word_category_check
  check (daily_word_id is null or category = 'word');

-- Defense in depth: free members cannot insert unlinked Table posts, including
-- category = 'word' without a published daily_word_id (API bypass).
create or replace function public.enforce_free_daily_word_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'INSERT' then
    return new;
  end if;

  if new.user_id is distinct from auth.uid() then
    raise exception 'community_posts.user_id must equal auth.uid()';
  end if;

  if public.is_pro() then
    return new;
  end if;

  -- Free path: published Daily Word comment only.
  if new.category is distinct from 'word'
     or new.daily_word_id is null
     or not exists (
       select 1
       from public.daily_words as w
       where w.id = new.daily_word_id
         and w.date <= (timezone('utc', now()))::date
     ) then
    raise exception 'Free members may only comment on a published Daily Word';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_free_daily_word_comment() from public, anon;
grant execute on function public.enforce_free_daily_word_comment() to authenticated;

drop trigger if exists trg_enforce_free_daily_word_comment on public.community_posts;
create trigger trg_enforce_free_daily_word_comment
  before insert on public.community_posts
  for each row
  execute function public.enforce_free_daily_word_comment();

-- Free: linked Daily Word comment only. Pro: any Table post.
-- Unlinked category = 'word' requires is_pro() (no free API bypass).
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

-- Updates stay Pro-only (free members cannot edit posts or re-label category).
drop policy if exists posts_update_own on public.community_posts;
create policy posts_update_own on public.community_posts
  for update to authenticated
  using (auth.uid() = user_id and public.is_pro())
  with check (auth.uid() = user_id and public.is_pro());

-- Allow clients to send daily_word_id on insert.
grant insert (user_id, name, location, stage, category, body, daily_word_id)
  on public.community_posts to authenticated;

notify pgrst, 'reload schema';

commit;
