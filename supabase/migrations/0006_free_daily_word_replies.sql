-- DRAFT — do not apply to production without explicit approval.
--
-- Free members may reply on Daily Word posts only: the parent community_posts
-- row must have a published daily_word_id (same date rule as 0004).
-- Pro may still reply on any post. Reactions stay Pro-only (0002).

begin;

drop policy if exists replies_insert_own on public.post_replies;
create policy replies_insert_own on public.post_replies
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      public.is_pro()
      or exists (
        select 1
        from public.community_posts as p
        join public.daily_words as w on w.id = p.daily_word_id
        where p.id = post_id
          and p.daily_word_id is not null
          and w.date <= (timezone('utc', now()))::date
      )
    )
  );

notify pgrst, 'reload schema';

commit;
