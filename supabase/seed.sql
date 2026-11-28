-- Seed data for Christian Dating Do's & Don'ts
-- Run AFTER 0001_init.sql. Runs as the service role, so RLS is bypassed.

-- ============================================================
-- DAILY WORDS, ensure there is always one for "today"
-- ============================================================
insert into public.daily_words (date, type, body, reference, translation, reflection) values
  (current_date,
   'VERSE',
   '“Be still, and know that I am God; I will be exalted among the nations, I will be exalted in the earth.”',
   'Psalm 46:10', 'NIV',
   'Stillness is not doing nothing. It is choosing to stop forcing an answer and let God be God while you wait.'),
  (current_date - 1,
   'VERSE',
   '“Above all else, guard your heart, for everything you do flows from it.”',
   'Proverbs 4:23', 'NIV',
   'Guarding is active. It is not a wall. It is a watchful gate. What you let through becomes what flows out into the relationships you build.'),
  (current_date - 2,
   'DEVOTIONAL',
   'Love is patient because love is sure. It is not in a hurry to prove itself. If you find yourself rushing to certainty, ask: am I trusting God, or trying to manage Him?',
   '1 Corinthians 13, meditation', 'Reflection',
   'Today, name one place you''ve been impatient with God''s timing. Bring it to Him plainly. He can hold honesty better than you can hold pretending.'),
  (current_date - 3,
   'WISDOM',
   'The right person at the wrong time is still the wrong timing. God''s gifts come with His timing already attached. Waiting is not wasted time.',
   'A pastoral note', 'Devotional',
   'Where are you tempted to force a ''yes'' you sense is a ''not yet''?')
on conflict do nothing;

-- Community posts are NOT seeded. The Table starts empty and fills with real members.
