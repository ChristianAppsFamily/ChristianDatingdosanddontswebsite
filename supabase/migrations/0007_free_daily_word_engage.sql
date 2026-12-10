-- Free Daily Word engagement: reactions + owner updates.
-- Free members may react on linked published Daily Word posts (and their replies),
-- and may update their own Daily Word posts/replies. Pro keeps full update/react.
-- Apply after 0004 (daily_word_id) and 0006 (free DW replies). Production apply
-- requires explicit approval — verify locally first.

begin;

-- Posts: Pro may update any own row; free may update own linked Daily Word comments.
drop policy if exists posts_update_own on public.community_posts;
create policy posts_update_own on public.community_posts
  for update to authenticated
  using (
    auth.uid() = user_id
    and (
      public.is_pro()
      or (
        daily_word_id is not null
        and exists (
          select 1
          from public.daily_words as w
          where w.id = daily_word_id
            and w.date <= (timezone('utc', now()))::date
        )
      )
    )
  )
  with check (
    auth.uid() = user_id
    and (
      public.is_pro()
      or (
        daily_word_id is not null
        and exists (
          select 1
          from public.daily_words as w
          where w.id = daily_word_id
            and w.date <= (timezone('utc', now()))::date
        )
      )
    )
  );

-- Replies: Pro may update any own reply; free only when parent is linked Daily Word.
drop policy if exists replies_update_own on public.post_replies;
create policy replies_update_own on public.post_replies
  for update to authenticated
  using (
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
  )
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

-- Post reactions: Pro anywhere; free only on linked published Daily Word posts.
drop policy if exists post_reactions_insert_own on public.post_reactions;
create policy post_reactions_insert_own on public.post_reactions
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

drop policy if exists post_reactions_update_own on public.post_reactions;
create policy post_reactions_update_own on public.post_reactions
  for update to authenticated
  using (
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
  )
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

-- Reply reactions: Pro anywhere; free only when parent post is linked Daily Word.
drop policy if exists reply_reactions_insert_own on public.reply_reactions;
create policy reply_reactions_insert_own on public.reply_reactions
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      public.is_pro()
      or exists (
        select 1
        from public.post_replies as r
        join public.community_posts as p on p.id = r.post_id
        join public.daily_words as w on w.id = p.daily_word_id
        where r.id = reply_id
          and p.daily_word_id is not null
          and w.date <= (timezone('utc', now()))::date
      )
    )
  );

drop policy if exists reply_reactions_update_own on public.reply_reactions;
create policy reply_reactions_update_own on public.reply_reactions
  for update to authenticated
  using (
    auth.uid() = user_id
    and (
      public.is_pro()
      or exists (
        select 1
        from public.post_replies as r
        join public.community_posts as p on p.id = r.post_id
        join public.daily_words as w on w.id = p.daily_word_id
        where r.id = reply_id
          and p.daily_word_id is not null
          and w.date <= (timezone('utc', now()))::date
      )
    )
  )
  with check (
    auth.uid() = user_id
    and (
      public.is_pro()
      or exists (
        select 1
        from public.post_replies as r
        join public.community_posts as p on p.id = r.post_id
        join public.daily_words as w on w.id = p.daily_word_id
        where r.id = reply_id
          and p.daily_word_id is not null
          and w.date <= (timezone('utc', now()))::date
      )
    )
  );

notify pgrst, 'reload schema';

commit;
