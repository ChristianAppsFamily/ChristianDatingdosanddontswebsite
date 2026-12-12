-- Apply after 0007 and 0010 with production approval.
begin;

create schema studio_private;
revoke all on schema studio_private from public, anon, authenticated;

create table studio_private.editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table studio_private.daily_word_notes (
  word_id uuid primary key references public.daily_words(id) on delete cascade,
  notes text not null
);

alter table public.daily_words
  add column devotional_title text,
  add column devotional_body text,
  add column publication_status text not null default 'legacy'
    check (publication_status in ('legacy', 'draft', 'scheduled')),
  add column scheduled_at timestamptz,
  add column publishing_zone text not null default 'UTC',
  add column updated_at timestamptz not null default now(),
  add constraint daily_word_schedule_complete check (
    publication_status <> 'scheduled' or (
      scheduled_at is not null and length(btrim(body)) > 0 and nullif(btrim(reference), '') is not null
      and nullif(btrim(translation), '') is not null and nullif(btrim(devotional_title), '') is not null
      and nullif(btrim(devotional_body), '') is not null
    )
  );

-- For scheduled content this is the time the experience becomes public. No cron
-- job is required, and a delay in a job cannot publish only one part of a reading.
alter table public.daily_words add column published_at timestamptz
  generated always as (case when publication_status = 'scheduled' then scheduled_at end) stored;

create function public.daily_word_is_published(p_date date, p_status text, p_scheduled_at timestamptz)
returns boolean language sql stable set search_path = ''
as $$
  select case p_status
    when 'legacy' then p_date <= (now() at time zone 'UTC')::date
    when 'scheduled' then p_scheduled_at <= now()
    else false end;
$$;

-- Restrict existing SELECT policies too, including installations with an
-- additional public-read policy. Editor reads use guarded functions below.
create policy daily_word_publication_gate on public.daily_words as restrictive
  for select using (public.daily_word_is_published(date, publication_status, scheduled_at));

alter table public.daily_guidance add column is_draft boolean not null default false;
create policy daily_guidance_hide_drafts on public.daily_guidance as restrictive
  for select using (not is_draft);

create function public.get_published_daily_word(p_id uuid default null)
returns table (
  id uuid, date date, type text, body text, reference text, translation text, reflection text,
  devotional_title text, devotional_body text
)
language sql stable security invoker set search_path = ''
as $$
  select w.id,w.date,w.type,w.body,w.reference,w.translation,w.reflection,w.devotional_title,w.devotional_body
  from public.daily_words w
  where (p_id is null or w.id = p_id)
    and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
  order by w.date desc, w.scheduled_at desc nulls last, w.created_at desc, w.id desc
  limit 1;
$$;

create function public.admin_studio_access()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from studio_private.editors where user_id = (select auth.uid()));
$$;

create function studio_private.require_editor()
returns void language plpgsql stable set search_path = ''
as $$
begin
  if not public.admin_studio_access() then
    raise exception 'Admin Studio access is required.' using errcode = '42501';
  end if;
end;
$$;

create function studio_private.daily_word_json(w public.daily_words)
returns jsonb language sql stable set search_path = ''
as $$
  select to_jsonb(w) || jsonb_build_object(
    'notes', coalesce((select n.notes from studio_private.daily_word_notes n where n.word_id = w.id), ''),
    'publication_time', coalesce(to_char(w.scheduled_at at time zone w.publishing_zone, 'HH24:MI'), '00:00'),
    'status', case when public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at) then 'published'
      when w.publication_status = 'legacy' then 'scheduled' else w.publication_status end
  );
$$;

create function public.admin_publishing_calendar(p_month date)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  first_day date := date_trunc('month', p_month::timestamp)::date;
  next_month date := (first_day + interval '1 month')::date;
begin
  perform studio_private.require_editor();
  return jsonb_build_object(
    'words', coalesce((select jsonb_agg(studio_private.daily_word_json(w) order by w.date,w.created_at,w.id)
      from public.daily_words w where w.date >= first_day and w.date < next_month), '[]'::jsonb),
    'guidance', coalesce((select jsonb_agg(to_jsonb(g) order by g.publish_on,g.stage)
      from public.daily_guidance g where g.publish_on >= first_day and g.publish_on < next_month), '[]'::jsonb),
    'questions', coalesce((select jsonb_agg(to_jsonb(q) order by q.week_start,q.stage)
      from public.weekly_prompts q where q.week_start >= date_trunc('week', first_day::timestamp)::date
        and q.week_start < next_month), '[]'::jsonb)
  );
end;
$$;

create function studio_private.translation_supported(p_translation text)
returns boolean language sql immutable set search_path = ''
as $$
  select p_translation in ('WEB','KJV','NKJV','ASV','BBE','YLT','NIV','ESV','NLT','NASB','CSB','RSV','NRSV','AMP','CEV','GNT','MSG','NET','ISV','LSB');
$$;

create function public.admin_save_daily_word(p_entry jsonb, p_schedule boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  target_word_id uuid := nullif(p_entry->>'id','')::uuid;
  day date := (p_entry->>'date')::date;
  tz text := coalesce(nullif(btrim(p_entry->>'publishing_zone'),''),'UTC');
  local_at timestamp;
  goes_live timestamptz;
  status text;
  passage text := coalesce(nullif(btrim(p_entry->>'body'),''),'');
  ref text := nullif(btrim(p_entry->>'reference'),'');
  version text := upper(nullif(btrim(p_entry->>'translation'),''));
  title text := nullif(btrim(p_entry->>'devotional_title'),'');
  devotional text := nullif(btrim(p_entry->>'devotional_body'),'');
  old_word public.daily_words;
  updated_word public.daily_words;
  already_live boolean;
begin
  perform studio_private.require_editor();
  if day is null or not isfinite(day) or length(passage) > 24000 or length(title) > 240 or length(devotional) > 40000
      or length(ref) > 240 or length(version) > 24 or length(p_entry->>'notes') > 10000 then
    raise exception 'Check the date and field lengths.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('studio_daily_word'), (day - date '2000-01-01'));
  if target_word_id is not null then
    select * into strict old_word from public.daily_words where id = target_word_id for update;
    if (p_entry->>'updated_at')::timestamptz is distinct from old_word.updated_at then
      raise exception 'This reading changed while you were editing. Reload the calendar before saving.' using errcode = '40001';
    end if;
  end if;
  if (target_word_id is null or day <> old_word.date)
     and exists (select 1 from public.daily_words where date = day and id is distinct from target_word_id) then
    raise exception 'Daily Word already exists on %.', day using errcode = '23505';
  end if;
  already_live := coalesce(public.daily_word_is_published(old_word.date,old_word.publication_status,old_word.scheduled_at),false);
  if version is not null and not studio_private.translation_supported(version)
      and version is distinct from upper(old_word.translation) then
    raise exception 'Unsupported Bible translation.' using errcode = '22023';
  end if;
  if already_live then
    if day <> old_word.date then
      raise exception 'A published reading keeps its original date.' using errcode = '22023';
    end if;
    if passage = '' or ((title is null) <> (devotional is null)) then
      raise exception 'Keep the Scripture and complete both devotional fields before updating a live reading.' using errcode = '22023';
    end if;
    status := old_word.publication_status;
    tz := old_word.publishing_zone;
    goes_live := old_word.scheduled_at;
  else
    if not exists (select 1 from pg_timezone_names where name = tz) then
      raise exception 'Enter a valid publishing time zone.' using errcode = '22023';
    end if;
    if coalesce(p_entry->>'publication_time','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      raise exception 'Enter a publication time in HH:MM format.' using errcode = '22023';
    end if;
    local_at := day + (p_entry->>'publication_time')::time;
    goes_live := local_at at time zone tz;
    if goes_live at time zone tz <> local_at then
      raise exception 'The selected local time does not exist in that time zone.' using errcode = '22023';
    end if;
    status := case when p_schedule then 'scheduled' else 'draft' end;
    if p_schedule and (passage = '' or ref is null or version is null or title is null or devotional is null) then
      raise exception 'Scripture, reference, translation, devotional title and devotional body are required.' using errcode = '22023';
    end if;
    if p_schedule and goes_live <= now() then
      raise exception 'Choose a publication time in the future.' using errcode = '22023';
    end if;
  end if;

  if target_word_id is null then
    insert into public.daily_words (date,body,reference,translation,devotional_title,devotional_body,publication_status,scheduled_at,publishing_zone)
      values (day,passage,ref,version,title,devotional,status,goes_live,tz) returning * into updated_word;
  else
    update public.daily_words set date = day, body = passage, reference = ref, translation = version, devotional_title = title,
      devotional_body = devotional, publication_status = status, scheduled_at = goes_live, publishing_zone = tz, updated_at = now()
      where id = target_word_id returning * into updated_word;
  end if;
  insert into studio_private.daily_word_notes (word_id, notes)
    values (updated_word.id,coalesce(p_entry->>'notes',''))
    on conflict (word_id) do update set notes = excluded.notes;
  return studio_private.daily_word_json(updated_word);
end;
$$;

create function public.admin_save_daily_guidance(p_entry jsonb, p_draft boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  day date := (p_entry->>'publish_on')::date;
  target text := nullif(p_entry->>'stage','');
begin
  perform studio_private.require_editor();
  insert into public.daily_guidance (publish_on,stage,do_headline,do_guidance,do_scripture,dont_headline,dont_guidance,dont_scripture,is_draft)
    values (day,target,btrim(p_entry->>'do_headline'),btrim(p_entry->>'do_guidance'),btrim(p_entry->>'do_scripture'),
            btrim(p_entry->>'dont_headline'),btrim(p_entry->>'dont_guidance'),btrim(p_entry->>'dont_scripture'),p_draft)
    on conflict (publish_on,stage) do update set
      do_headline = excluded.do_headline, do_guidance = excluded.do_guidance, do_scripture = excluded.do_scripture,
      dont_headline = excluded.dont_headline, dont_guidance = excluded.dont_guidance, dont_scripture = excluded.dont_scripture,
      is_draft = excluded.is_draft;
end;
$$;

create function public.admin_save_weekly_question(p_week date,p_stage text,p_question text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform studio_private.require_editor();
  if p_week is null or not isfinite(p_week) or extract(isodow from p_week) <> 1
      or char_length(btrim(coalesce(p_question,''))) not between 1 and 1000 then
    raise exception 'Enter a Monday date and a question of up to 1,000 characters.' using errcode = '22023';
  end if;
  insert into public.weekly_prompts (week_start,stage,question) values (p_week,p_stage,btrim(p_question))
    on conflict (week_start,stage) do update set question = excluded.question;
end;
$$;

create function public.admin_import_daily_drafts(p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare entry jsonb; imported integer := 0; skipped jsonb := '[]'::jsonb;
begin
  perform studio_private.require_editor();
  if jsonb_array_length(p_rows) not between 1 and 200 then
    raise exception 'Import 1–200 rows at a time.' using errcode = '22023';
  end if;
  for entry in select value from jsonb_array_elements(p_rows) order by value->'word'->>'date' loop
    begin
    perform public.admin_save_daily_word((entry->'word') - 'id' - 'notes' ||
      jsonb_build_object('publication_time','00:00','publishing_zone','UTC'),false);
    if jsonb_typeof(entry->'guidance') = 'object' then
      -- Import must not update a scheduled or previously published pair.
      insert into public.daily_guidance (publish_on,do_headline,do_guidance,do_scripture,dont_headline,dont_guidance,dont_scripture,is_draft)
      select (entry->'word'->>'date')::date, btrim(g->>'do_headline'), btrim(g->>'do_guidance'), btrim(g->>'do_scripture'),
        btrim(g->>'dont_headline'), btrim(g->>'dont_guidance'), btrim(g->>'dont_scripture'), true
      from (select entry->'guidance' g) data;
    end if;
    imported := imported + 1;
    exception when unique_violation then
      skipped := skipped || jsonb_build_array(entry->'word'->>'date');
    end;
  end loop;
  return jsonb_build_object('imported',imported,'skipped',skipped);
end;
$$;

create function public.admin_schedule_daily_batch(p_ids uuid[])
returns integer language plpgsql security definer set search_path = ''
as $$
declare w public.daily_words; scheduled_count integer := 0;
begin
  perform studio_private.require_editor();
  if coalesce(cardinality(p_ids),0) not between 1 and 200 then
    raise exception 'Select 1–200 drafts.' using errcode = '22023';
  end if;
  for w in select * from public.daily_words where id = any(p_ids) and publication_status = 'draft' order by date,id loop
    perform public.admin_save_daily_word(studio_private.daily_word_json(w),true);
    update public.daily_guidance set is_draft = false where publish_on = w.date and stage is null and is_draft;
    scheduled_count := scheduled_count + 1;
  end loop;
  return scheduled_count;
end;
$$;

revoke all on function public.get_published_daily_word(uuid) from public;
grant execute on function public.get_published_daily_word(uuid) to anon, authenticated;
revoke all on function public.admin_studio_access(), public.admin_publishing_calendar(date),
  public.admin_save_daily_word(jsonb,boolean), public.admin_save_daily_guidance(jsonb,boolean),
  public.admin_save_weekly_question(date,text,text), public.admin_import_daily_drafts(jsonb),
  public.admin_schedule_daily_batch(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_studio_access(), public.admin_publishing_calendar(date),
  public.admin_save_daily_word(jsonb,boolean), public.admin_save_daily_guidance(jsonb,boolean),
  public.admin_save_weekly_question(date,text,text), public.admin_import_daily_drafts(jsonb),
  public.admin_schedule_daily_batch(uuid[]) to authenticated;

-- Daily Word discussion policies use the same publication instant as the reader.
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
         and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
     ) then
    raise exception 'Free members may only comment on a published Daily Word';
  end if;

  return new;
end;
$$;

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
            and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
        )
      )
    )
  );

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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
      )
    )
  );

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
            and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
            and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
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
          and public.daily_word_is_published(w.date,w.publication_status,w.scheduled_at)
      )
    )
  );

notify pgrst, 'reload schema';
commit;
