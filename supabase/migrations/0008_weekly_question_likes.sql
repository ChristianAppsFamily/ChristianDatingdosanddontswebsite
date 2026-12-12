-- Apply after 0005. Production apply requires explicit approval.
begin;

create table public.weekly_prompt_likes (
  prompt_id uuid not null references public.weekly_prompts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (prompt_id, user_id)
);

alter table public.weekly_prompt_likes enable row level security;
revoke all on public.weekly_prompt_likes from public, anon, authenticated;

-- Expose a count and the current member's state without exposing the member list.
create function public.get_weekly_prompt_like(p_prompt_id uuid)
returns table (like_count bigint, liked boolean)
language sql stable security definer set search_path = ''
as $$
  select count(l.user_id), coalesce(bool_or(l.user_id = auth.uid()), false)
  from public.weekly_prompts as q
  left join public.weekly_prompt_likes as l on l.prompt_id = q.id
  where auth.uid() is not null
    and q.id = p_prompt_id
    and q.week_start <= (timezone('utc', now()))::date + 1
  group by q.id;
$$;

create function public.set_weekly_prompt_like(p_prompt_id uuid, p_liked boolean)
returns table (like_count bigint, liked boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  member_id uuid := auth.uid();
begin
  if member_id is null or p_liked is null or not exists (
    select 1 from public.weekly_prompts as q
    where q.id = p_prompt_id and q.week_start <= (timezone('utc', now()))::date + 1
  ) then
    raise exception 'That weekly question is unavailable.' using errcode = '42501';
  end if;

  -- Keep overlapping writes from the same account and question in serial order.
  perform pg_advisory_xact_lock(hashtextextended(member_id::text || ':' || p_prompt_id::text, 0));

  if p_liked then
    insert into public.weekly_prompt_likes (prompt_id, user_id)
    values (p_prompt_id, member_id)
    on conflict (prompt_id, user_id) do nothing;
  else
    delete from public.weekly_prompt_likes
    where prompt_id = p_prompt_id and user_id = member_id;
  end if;

  return query select * from public.get_weekly_prompt_like(p_prompt_id);
end;
$$;

revoke all on function public.get_weekly_prompt_like(uuid) from public, anon, authenticated;
revoke all on function public.set_weekly_prompt_like(uuid, boolean) from public, anon, authenticated;
grant execute on function public.get_weekly_prompt_like(uuid) to authenticated;
grant execute on function public.set_weekly_prompt_like(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
