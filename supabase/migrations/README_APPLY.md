# Migration apply gate

`0004_daily_word_comments.sql`, `0005_saved_words_and_journal.sql`, `0006_free_daily_word_replies.sql`, and `0007_free_daily_word_engage.sql` are ready to apply **only after Spencer explicitly approves production SQL**.

Do **not** run `supabase db push` against production (`rprxrikowttufcmlbijy`). Remote CLI history is empty even though earlier objects exist; `db push` would re-attempt `0001`–`0003` and fail or conflict.

Do **not** run `supabase migration repair` until the verification matrix below has been checked against a fresh schema/data dump (not “table exists” alone).

## Free Daily Word comment enforcement (0004)

Free members may insert into `community_posts` **only** when all of these hold:

1. `category = 'word'`
2. `daily_word_id` is set
3. That id references a `daily_words` row with `date <= UTC today`

Unlinked `category = 'word'` (no `daily_word_id`) is **Pro-only**. That closes the API bypass of Table gating.

Enforced twice:

- RLS policy `posts_insert_own`
- `BEFORE INSERT` trigger `trg_enforce_free_daily_word_comment` → `enforce_free_daily_word_comment()`

Updates remain Pro-only (free cannot re-label a comment into a Table post).

## Production verification (read-only dump — do not treat as apply)

Compared linked `supabase db dump --linked` schema + data samples to migration files:

| Migration | Verified beyond table names | Status |
| --- | --- | --- |
| `0001_init.sql` | Core tables `users`, `daily_words`, `community_posts`, reactions/replies/flags; FKs present | Present — skip |
| `0002_pro_gating.sql` | `is_pro()` body reads `users.is_premium`; `posts_insert_own` / replies / reactions require `is_pro()`; subscription columns on `users` | Present — skip |
| `0003_shared_checklist.sql` | Checklist tables; exact policy names; `checklist_items_unique_personal` + `checklist_checks_item_id_idx`; **12** default `dcd00000-…` items; **66** suggestions (ids 1–66) | Present — skip (not idempotent) |
| `0004_daily_word_comments.sql` | No `daily_word_id` column; no free-comment trigger; insert policy still Pro-only | **Missing — apply after approval** |
| `0005_saved_words_and_journal.sql` | No `saved_words` / `reflections` / `weekly_prompts` | **Missing — apply after approval** |

Published Daily Word on prod: at least one row (`2026-12-10`, Proverbs 4:23).

## Exact production SQL steps (after explicit approval only)

1. **Skip** `0001`, `0002`, `0003`.
2. SQL Editor → paste and run the full file [`0004_daily_word_comments.sql`](0004_daily_word_comments.sql) (ends with `notify pgrst, 'reload schema'`).
3. SQL Editor → paste and run the full file [`0005_saved_words_and_journal.sql`](0005_saved_words_and_journal.sql).
4. SQL Editor → paste and run the full file [`0006_free_daily_word_replies.sql`](0006_free_daily_word_replies.sql) (after 0004).
5. SQL Editor → paste and run the full file [`0007_free_daily_word_engage.sql`](0007_free_daily_word_engage.sql) (after 0004/0006).
6. If PostgREST still caches old schema:

```sql
notify pgrst, 'reload schema';
```

7. Only after steps 2–6 succeed, align CLI history (metadata only — does not re-run SQL):

```bash
supabase link --project-ref rprxrikowttufcmlbijy
supabase migration repair --status applied 0001 0002 0003 0004 0005 0006 0007
supabase migration list
```

## Free Daily Word replies (0006)

Free members may insert into `post_replies` **only** when the parent `community_posts` row has a published `daily_word_id` (`date <= UTC today`). Pro may reply on any post.

Apply **after** 0004 (needs `daily_word_id` on posts). Do not apply to production without explicit approval; verify on local Supabase first.

Website rule: free engagement (reply/react) is offered on the **Daily Word page** only; The Table stays read-only for free even when Daily Word posts appear there.

## Free Daily Word reactions + owner updates (0007)

- Free may react on linked published Daily Word posts and their replies.
- Free may update their own linked Daily Word posts and replies on those parents.
- Pro keeps full react/update on own content.
- Deletes remain owner-only (already open).

## Post-apply checks

- Free: linked Daily Word comment succeeds; unlinked `category=word` API insert fails; prayer insert fails.
- Free: reply/react on a Daily Word post succeeds; reply/react on prayer/praise/wisdom fails.
- Free: update own Daily Word comment/reply succeeds; update prayer post fails.
- Pro: Table post / reply / react / update OK.
- Free: Journal + saved words OK; checklist still loads.
- REST: `community_posts?select=id,daily_word_id` no `42703`; `saved_words` / `reflections` no `PGRST205`.

## Weekly question likes (0008)

After confirming 0005 is present, apply [0008](0008_weekly_question_likes.sql) only with production approval. This adds one private like row per member and published question, plus authenticated RPCs that return the total and the current member's state. It does not modify community reactions or Journal entries.

Test with two signed-in accounts. Like from both, reload, and unlike from one. Each account should see the shared count and its own selected state. Change to a stage with a different prompt and verify that prompt has its own count.

## The Table conversations (0009)

With separate production approval, apply [0009](0009_table_conversations.sql) after the shared community migrations. It adds Question as a post category, optional links from replies to their parent comment, and bounded conversation reads. Existing replies remain top-level comments and existing reactions retain their records. Until 0009 is applied, clients use the existing flat comments and existing post categories.

## Daily guidance and Journal prompts (0010)

Apply [0010](0010_daily_guidance.sql) after the existing Daily Word and Journal schema, with separate production approval. The weekly question likes feature uses [0008](0008_weekly_question_likes.sql) and its existing question IDs. Apply that migration separately if it is still pending.

Use the Supabase Dashboard Table Editor as the publishing control. In `daily_guidance`, insert or import one general row per publication date with a headline, supporting sentence and Scripture reference for each card. Schedule both cards together by setting `publish_on`. Leave `stage` empty for the general pair. An optional pair for a specific stage overrides the general pair for those members. Future pairs become available at midnight UTC, on the same schedule as Daily Word. The checklist remains available when a pair is missing. Fill every upcoming date to maintain daily coverage.

In `weekly_prompts`, publish the question under the intended stage (`seeking`, `dating`, `engaged` or `starting`) and the Monday date of its UTC publication week. Use the existing row for corrections so its likes and Journal links retain the same ID. Verify the member sees only their current question in Journal, and that an account with no current question sees the Scripture and editor.

## Daily Word devotional and Admin Studio (0011)

Apply [0011](0011_devotional_studio.sql) after 0007 and 0010, with production approval. It adds the devotional and schedule to the existing Daily Word record. Earlier readings retain their IDs, reflections, and publication behavior. New readings use the selected local date, time, and IANA time zone. The database serves both Scripture and devotional starting at the same scheduled instant. Clients released before this change may still wait for the UTC calendar date when the selected time zone is ahead of UTC.

A Supabase project administrator can enable an existing signed-in editor by adding their verified Auth user UUID in the SQL Editor:

```sql
insert into studio_private.editors (user_id)
values ('REPLACE_WITH_THE_EDITOR_AUTH_USER_UUID')
on conflict do nothing;
```

That account can open `/admin`. The **Publishing** calendar manages Daily Word, both guidance cards, and the stage-specific Weekly Question. Daily Word can be incomplete as a draft and must be ready before it is scheduled. Use a future time for scheduling. To make a correction to a published reading, edit its existing record on the calendar. Its devotional and discussion stay on the same reading ID. Editorial notes are stored separately from member-facing content.

**Import CSV** supplies the template. Quoted multiline devotional text and UTF-8 are supported. Valid rows save as drafts, and existing dates are skipped. Legacy Scripture-only CSV files can be imported with `date,body,reference,translation`; add the devotional in Studio before scheduling. Bulk scheduling uses the saved time zone and time for each selected reading. The imported general guidance pair keeps its existing midnight UTC publication schedule.

Verify as an editor and a normal member. Check that a future pair is hidden, a normal member cannot open Studio or read its notes, and an existing historical reading still opens through Saved Words and its discussion links.
