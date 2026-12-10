# Migration apply gate

`0004_daily_word_comments.sql`, `0005_saved_words_and_journal.sql`, and `0006_free_daily_word_replies.sql` are ready to apply **only after Spencer explicitly approves production SQL**.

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
5. If PostgREST still caches old schema:

```sql
notify pgrst, 'reload schema';
```

6. Only after steps 2–5 succeed, align CLI history (metadata only — does not re-run SQL):

```bash
supabase link --project-ref rprxrikowttufcmlbijy
supabase migration repair --status applied 0001 0002 0003 0004 0005 0006
supabase migration list
```

## Free Daily Word replies (0006)

Free members may insert into `post_replies` **only** when the parent `community_posts` row has a published `daily_word_id` (`date <= UTC today`). Pro may reply on any post. Reactions remain Pro-only.

Apply **after** 0004 (needs `daily_word_id` on posts). Do not apply to production without explicit approval; verify on local Supabase first.

## Post-apply checks

- Free: linked Daily Word comment succeeds; unlinked `category=word` API insert fails; prayer/react fail.
- Free: reply on a Daily Word post succeeds; reply on prayer/praise/wisdom fails.
- Pro: Table post / reply / react OK (including unlinked `word` if used).
- Free: Journal + saved words OK; checklist still loads.
- REST: `community_posts?select=id,daily_word_id` no `42703`; `saved_words` / `reflections` no `PGRST205`.
