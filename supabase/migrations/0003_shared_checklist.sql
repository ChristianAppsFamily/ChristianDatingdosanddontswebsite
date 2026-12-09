begin;

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade,
  kind text not null check (kind in ('do', 'dont')),
  text text not null check (char_length(text) <= 120 and text ~ '[^[:space:]]'),
  sort_order integer not null default 1000,
  created_at timestamptz not null default now()
);

create unique index checklist_items_unique_personal on public.checklist_items (
  owner_id, kind, lower(btrim(regexp_replace(replace(text, '’', ''''), '[[:space:]]+', ' ', 'g')))
) where owner_id is not null;

create table public.checklist_checks (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.checklist_items (id) on delete cascade,
  primary key (user_id, item_id)
);

create index checklist_checks_item_id_idx on public.checklist_checks (item_id);

create table public.checklist_suggestions (
  id integer primary key,
  kind text not null check (kind in ('do', 'dont')),
  text text not null check (char_length(btrim(text)) between 1 and 120),
  category text not null,
  stages text[] not null default '{}'
    check (stages <@ array['seeking', 'dating', 'engaged', 'starting']::text[])
);

alter table public.checklist_items enable row level security;
alter table public.checklist_checks enable row level security;
alter table public.checklist_suggestions enable row level security;

revoke all on public.checklist_items, public.checklist_checks, public.checklist_suggestions
  from public, anon, authenticated;
grant select on public.checklist_items, public.checklist_checks, public.checklist_suggestions to authenticated;
grant insert (owner_id, kind, text) on public.checklist_items to authenticated;
grant insert (user_id, item_id) on public.checklist_checks to authenticated;
grant delete on public.checklist_items, public.checklist_checks to authenticated;

create policy checklist_items_read on public.checklist_items
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy checklist_items_add_own on public.checklist_items
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy checklist_items_delete_own on public.checklist_items
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy checklist_checks_read_own on public.checklist_checks
  for select to authenticated using (user_id = (select auth.uid()));
create policy checklist_checks_add_own on public.checklist_checks
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.checklist_items as item
      where item.id = checklist_checks.item_id
        and (item.owner_id is null or item.owner_id = (select auth.uid()))
    )
  );
create policy checklist_checks_delete_own on public.checklist_checks
  for delete to authenticated using (user_id = (select auth.uid()));

create policy checklist_suggestions_read on public.checklist_suggestions
  for select to authenticated using (true);

-- Stable IDs preserve progress when default wording or ordering changes.
insert into public.checklist_items (id, kind, text, sort_order) values
  ('dcd00000-0000-4000-8000-000000000001', 'do', 'Pray together daily', 1),
  ('dcd00000-0000-4000-8000-000000000002', 'do', 'Set clear boundaries', 2),
  ('dcd00000-0000-4000-8000-000000000003', 'do', 'Seek godly counsel', 3),
  ('dcd00000-0000-4000-8000-000000000004', 'do', 'Attend church together', 4),
  ('dcd00000-0000-4000-8000-000000000005', 'do', 'Communicate openly and honestly', 5),
  ('dcd00000-0000-4000-8000-000000000006', 'do', 'Keep Christ at the center', 6),
  ('dcd00000-0000-4000-8000-000000000007', 'dont', 'Rush into physical intimacy', 1),
  ('dcd00000-0000-4000-8000-000000000008', 'dont', 'Ignore obvious red flags', 2),
  ('dcd00000-0000-4000-8000-000000000009', 'dont', 'Isolate from community', 3),
  ('dcd00000-0000-4000-8000-000000000010', 'dont', 'Compromise your convictions', 4),
  ('dcd00000-0000-4000-8000-000000000011', 'dont', 'Make decisions out of loneliness', 5),
  ('dcd00000-0000-4000-8000-000000000012', 'dont', 'Forget to give grace', 6);

-- The existing mobile suggestions become one shared catalog.
insert into public.checklist_suggestions (id, kind, text, category, stages) values
  (1, 'do', 'Read the Bible together', 'Faith', '{}'),
  (2, 'do', 'Pray for them by name', 'Faith', '{}'),
  (3, 'do', 'Pray for your future spouse', 'Faith', '{seeking}'),
  (4, 'do', 'Worship together on Sundays', 'Faith', '{dating,engaged}'),
  (5, 'do', 'Do a devotional as a couple', 'Faith', '{dating,engaged}'),
  (6, 'do', 'Fast and pray over big decisions', 'Faith', '{}'),
  (7, 'do', 'Bring your hopes to God first', 'Faith', '{}'),
  (8, 'do', 'Ask good questions and really listen', 'Communication', '{}'),
  (9, 'do', 'Talk about faith early on', 'Communication', '{seeking,dating}'),
  (10, 'do', 'Discuss finances openly', 'Communication', '{dating,engaged}'),
  (11, 'do', 'Talk through expectations for marriage', 'Communication', '{dating,engaged}'),
  (12, 'do', 'Schedule a weekly check-in', 'Communication', '{dating,engaged}'),
  (13, 'do', 'Apologize quickly and sincerely', 'Communication', '{}'),
  (14, 'do', 'Be honest about your past', 'Communication', '{dating,engaged,starting}'),
  (15, 'do', 'Agree on physical boundaries together', 'Boundaries', '{dating,engaged}'),
  (16, 'do', 'Plan dates in public places', 'Boundaries', '{seeking,dating}'),
  (17, 'do', 'Set a time to say goodnight', 'Boundaries', '{dating,engaged}'),
  (18, 'do', 'Guard your thought life', 'Boundaries', '{}'),
  (19, 'do', 'Take things at a healthy pace', 'Boundaries', '{}'),
  (20, 'do', 'Introduce them to your friends', 'Community', '{dating}'),
  (21, 'do', 'Find a mentor couple', 'Community', '{dating,engaged}'),
  (22, 'do', 'Do premarital counseling', 'Community', '{engaged}'),
  (23, 'do', 'Serve together at church', 'Community', '{dating,engaged}'),
  (24, 'do', 'Stay close to your friends', 'Community', '{}'),
  (25, 'do', 'Let trusted friends speak into your choices', 'Community', '{seeking,dating,starting}'),
  (26, 'do', 'Grow in contentment where you are', 'Heart & healing', '{seeking}'),
  (27, 'do', 'Give yourself time to heal', 'Heart & healing', '{starting}'),
  (28, 'do', 'Talk to a Christian counselor', 'Heart & healing', '{starting,engaged}'),
  (29, 'do', 'Forgive, even when it’s slow', 'Heart & healing', '{starting}'),
  (30, 'do', 'Celebrate others’ good news', 'Heart & healing', '{}'),
  (31, 'do', 'Rest in your identity in Christ', 'Heart & healing', '{}'),
  (32, 'do', 'Meet each other’s families', 'Everyday life', '{dating,engaged}'),
  (33, 'do', 'See how they treat others', 'Everyday life', '{seeking,dating}'),
  (34, 'do', 'Make a budget together', 'Everyday life', '{engaged}'),
  (35, 'do', 'Keep investing in your calling', 'Everyday life', '{seeking,starting}'),
  (36, 'do', 'Plan fun, simple dates', 'Everyday life', '{dating,engaged}'),
  (37, 'do', 'Put your kids’ well-being first', 'Everyday life', '{starting}'),
  (38, 'dont', 'Make them your source of worth', 'Faith', '{}'),
  (39, 'dont', 'Skip church to spend time together', 'Faith', '{dating,engaged}'),
  (40, 'dont', 'Treat prayer as a box to check', 'Faith', '{}'),
  (41, 'dont', 'Rush ahead of God’s timing', 'Faith', '{}'),
  (42, 'dont', 'Avoid hard conversations', 'Communication', '{dating,engaged}'),
  (43, 'dont', 'Fight over text', 'Communication', '{}'),
  (44, 'dont', 'Give the silent treatment', 'Communication', '{}'),
  (45, 'dont', 'Bring up old arguments', 'Communication', '{}'),
  (46, 'dont', 'Play games or keep them guessing', 'Communication', '{seeking,dating}'),
  (47, 'dont', 'Hide your debts or finances', 'Communication', '{dating,engaged}'),
  (48, 'dont', 'Stay over late alone', 'Boundaries', '{dating,engaged}'),
  (49, 'dont', 'Move in before marriage', 'Boundaries', '{dating,engaged}'),
  (50, 'dont', 'Send messages you’d hide from others', 'Boundaries', '{}'),
  (51, 'dont', 'Text late into the night', 'Boundaries', '{seeking,dating}'),
  (52, 'dont', 'Date someone who’s still married', 'Boundaries', '{seeking,starting}'),
  (53, 'dont', 'Drop your friends for the relationship', 'Community', '{dating,engaged}'),
  (54, 'dont', 'Ignore your family’s concerns', 'Community', '{}'),
  (55, 'dont', 'Share private details on social media', 'Community', '{dating,engaged}'),
  (56, 'dont', 'Compare your story to others’', 'Community', '{}'),
  (57, 'dont', 'Date to fill a lonely season', 'Heart & healing', '{seeking,starting}'),
  (58, 'dont', 'Rebound right after a breakup', 'Heart & healing', '{seeking,starting}'),
  (59, 'dont', 'Compare them to your ex', 'Heart & healing', '{dating,starting}'),
  (60, 'dont', 'Carry shame God already lifted', 'Heart & healing', '{}'),
  (61, 'dont', 'Settle for less than God’s best', 'Heart & healing', '{seeking}'),
  (62, 'dont', 'Put your life on hold while you wait', 'Heart & healing', '{seeking}'),
  (63, 'dont', 'Make the wedding bigger than the marriage', 'Everyday life', '{engaged}'),
  (64, 'dont', 'Overspend to impress', 'Everyday life', '{dating,engaged}'),
  (65, 'dont', 'Introduce your kids too soon', 'Everyday life', '{starting}'),
  (66, 'dont', 'Ignore how they handle anger', 'Everyday life', '{seeking,dating}');

notify pgrst, 'reload schema';

commit;
