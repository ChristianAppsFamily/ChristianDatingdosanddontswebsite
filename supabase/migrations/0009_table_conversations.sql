-- Apply after the existing shared community schema. Production approval is required.
begin;

alter table public.community_posts drop constraint if exists community_posts_category_check;
alter table public.community_posts add constraint community_posts_category_check
  check (category in ('prayer', 'praise', 'word', 'wisdom', 'question'));

-- Existing replies remain top-level comments. Use the same table and reaction rows.
alter table public.post_replies
  add column parent_reply_id uuid,
  add constraint post_replies_post_and_id_key unique (post_id, id),
  add constraint post_replies_parent_fk foreign key (post_id, parent_reply_id)
    references public.post_replies (post_id, id) on delete set null (parent_reply_id),
  add constraint post_replies_not_self check (id is distinct from parent_reply_id);

create index post_replies_conversation_idx
  on public.post_replies (post_id, parent_reply_id, created_at, id);

create function public.check_table_reply_parent()
returns trigger language plpgsql set search_path = ''
as $$
begin
  -- Allow FK cleanup to promote replies if their comment is deleted. Existing
  -- replies cannot be moved under another comment or into a different post.
  if tg_op = 'UPDATE' then
    if new.post_id is distinct from old.post_id
       or (new.parent_reply_id is distinct from old.parent_reply_id
           and (new.parent_reply_id is not null or pg_trigger_depth() = 1)) then
      raise exception 'A reply cannot be moved to another thread.' using errcode = '23514';
    end if;
  elsif new.parent_reply_id is not null then
    if not public.is_pro() then
      raise exception 'Replying to a comment at The Table requires Pro.' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.post_replies p
      where p.id = new.parent_reply_id and p.post_id = new.post_id and p.parent_reply_id is null
    ) then
      raise exception 'Reply to a comment in this post.' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger check_table_reply_parent
  before insert or update of parent_reply_id, post_id on public.post_replies
  for each row execute function public.check_table_reply_parent();

grant insert (parent_reply_id) on public.post_replies to authenticated;

-- Bounded previews per post + bounded nested previews. A security-invoker view
-- applies existing comment/reaction RLS and selects only fields the UI displays.
create view public.table_comment_details with (security_invoker = true) as
select c.id, c.post_id, c.parent_reply_id, c.user_id, c.name, c.stage, c.body, c.created_at,
  coalesce(rx.praying, 0) as praying,
  coalesce(rx.with_you, 0) as with_you,
  coalesce(rx.amen, 0) as amen,
  rx.my_reaction
from public.post_replies c
left join lateral (
  select count(*) filter (where kind = 'praying') as praying,
    count(*) filter (where kind = 'with_you') as with_you,
    count(*) filter (where kind = 'amen') as amen,
    max(kind) filter (where user_id = (select auth.uid())) as my_reaction
  from public.reply_reactions
  where reply_id = c.id
) rx on true;

revoke all on public.table_comment_details from public, anon, authenticated;
grant select on public.table_comment_details to authenticated;

create function public.get_table_conversations(
  p_post_ids uuid[], p_parent_id uuid default null,
  p_after_at timestamptz default null, p_after_id uuid default null,
  p_limit integer default 2
)
returns table (post_id uuid, total bigint, items jsonb)
language sql stable security invoker set search_path = ''
as $$
  with requested as (
    select distinct p.id
    from unnest(p_post_ids[1:20]) wanted(id)
    join public.community_posts p on p.id = wanted.id
  )
  select p.id,
    (select count(*) from public.post_replies c
     where c.post_id = p.id and c.parent_reply_id is not distinct from p_parent_id),
    coalesce((
      select jsonb_agg(to_jsonb(c) || jsonb_build_object(
        'nested_count', case when p_parent_id is null then
          (select count(*) from public.post_replies n where n.post_id = p.id and n.parent_reply_id = c.id)
          else 0 end,
        'nested_preview', case when p_parent_id is null then coalesce((
          select jsonb_agg(to_jsonb(n) order by n.created_at, n.id)
          from (
            select d.* from public.table_comment_details d
            where d.post_id = p.id and d.parent_reply_id = c.id
            order by d.created_at, d.id limit 2
          ) n
        ), '[]'::jsonb) else '[]'::jsonb end
      ) order by c.created_at, c.id)
      from (
        select d.* from public.table_comment_details d
        where d.post_id = p.id and d.parent_reply_id is not distinct from p_parent_id
          and (p_after_at is null or (d.created_at, d.id) > (p_after_at, p_after_id))
        order by d.created_at, d.id
        limit greatest(1, least(coalesce(p_limit, 2), 10))
      ) c
    ), '[]'::jsonb)
  from requested p;
$$;

revoke all on function public.get_table_conversations(uuid[], uuid, timestamptz, uuid, integer) from public, anon, authenticated;
grant execute on function public.get_table_conversations(uuid[], uuid, timestamptz, uuid, integer) to authenticated;

notify pgrst, 'reload schema';
commit;
