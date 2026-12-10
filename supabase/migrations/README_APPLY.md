# Migration apply gate

`0004_daily_word_comments.sql` and `0005_saved_words_and_journal.sql` are **drafted only**.

Do **not** run `supabase db push` / SQL Editor apply against production (`rprxrikowttufcmlbijy`) until Spencer explicitly approves.

Until then:
- Website falls back to localStorage for saves/journal
- Daily Word comments and cloud Library/Journal will fail RLS/schema until 0004/0005 are applied
- Mobile expects the same shared tables after approval
