-- Christian Dating Do's & Don'ts: Pro gating + premium lockdown
--
-- Access model:
--   * Anyone signed in (free) can read the Table.
--   * Posting, replying, and reacting require Pro (users.is_premium).
--   * users.is_premium and all billing columns are written ONLY by the Stripe
--     webhook (service role). Clients can never grant themselves Pro.
--
-- Safe to re-run.

-- ============================================================
-- 1. Billing columns
-- ============================================================
alter table public.users
  add column if not exists subscription_status    text,
  add column if not exists stripe_subscription_id text,
  add column if not exists current_period_end     timestamptz;

-- ============================================================
-- 2. Lock the users table to profile columns only
--    (previously the update/insert policies allowed any column,
--     including is_premium).
-- ============================================================
revoke insert, update on public.users from anon, authenticated;

grant insert (id, email, name, city, stage, plan) on public.users to authenticated;
grant update (id, email, name, city, stage, plan) on public.users to authenticated;

-- ============================================================
-- 3. is_pro() helper used by write policies
-- ============================================================
create or replace function public.is_pro()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_premium from public.users where id = auth.uid()),
    false
  );
$$;

revoke all on function public.is_pro() from public, anon;
grant execute on function public.is_pro() to authenticated;

-- ============================================================
-- 4. Reads: signed-in members only (no anonymous scraping)
-- ============================================================
drop policy if exists posts_read on public.community_posts;
create policy posts_read on public.community_posts
  for select to authenticated using (true);

drop policy if exists post_reactions_read on public.post_reactions;
create policy post_reactions_read on public.post_reactions
  for select to authenticated using (true);

drop policy if exists replies_read on public.post_replies;
create policy replies_read on public.post_replies
  for select to authenticated using (true);

drop policy if exists reply_reactions_read on public.reply_reactions;
create policy reply_reactions_read on public.reply_reactions
  for select to authenticated using (true);

-- ============================================================
-- 5. Writes: Pro only. Deleting your own content stays open to everyone
--    so a lapsed member can still remove what they posted.
-- ============================================================
drop policy if exists posts_insert_own on public.community_posts;
create policy posts_insert_own on public.community_posts
  for insert to authenticated
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists posts_update_own on public.community_posts;
create policy posts_update_own on public.community_posts
  for update to authenticated
  using (auth.uid() = user_id and public.is_pro())
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists posts_delete_own on public.community_posts;
create policy posts_delete_own on public.community_posts
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists replies_insert_own on public.post_replies;
create policy replies_insert_own on public.post_replies
  for insert to authenticated
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists replies_update_own on public.post_replies;
create policy replies_update_own on public.post_replies
  for update to authenticated
  using (auth.uid() = user_id and public.is_pro())
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists replies_delete_own on public.post_replies;
create policy replies_delete_own on public.post_replies
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists post_reactions_insert_own on public.post_reactions;
create policy post_reactions_insert_own on public.post_reactions
  for insert to authenticated
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists post_reactions_update_own on public.post_reactions;
create policy post_reactions_update_own on public.post_reactions
  for update to authenticated
  using (auth.uid() = user_id and public.is_pro())
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists post_reactions_delete_own on public.post_reactions;
create policy post_reactions_delete_own on public.post_reactions
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists reply_reactions_insert_own on public.reply_reactions;
create policy reply_reactions_insert_own on public.reply_reactions
  for insert to authenticated
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists reply_reactions_update_own on public.reply_reactions;
create policy reply_reactions_update_own on public.reply_reactions
  for update to authenticated
  using (auth.uid() = user_id and public.is_pro())
  with check (auth.uid() = user_id and public.is_pro());

drop policy if exists reply_reactions_delete_own on public.reply_reactions;
create policy reply_reactions_delete_own on public.reply_reactions
  for delete to authenticated using (auth.uid() = user_id);

-- flagged_posts: any signed-in member (free or Pro) may report content.
-- Policies from 0001 already cover this.

-- ============================================================
-- 6. Remove seeded demo content (replies and reactions cascade)
-- ============================================================
delete from public.community_posts where user_id is null;

-- ============================================================
-- 7. Daily Word copy refresh (keeps the DB in step with the site)
-- ============================================================
update public.daily_words
set reflection = 'Stillness is not doing nothing. It is choosing to stop forcing an answer and let God be God while you wait.'
where reference = 'Psalm 46:10';

update public.daily_words
set body = 'The right person at the wrong time is still the wrong timing. God''s gifts come with His timing already attached. Waiting is not wasted time.'
where reference = 'A pastoral note';
