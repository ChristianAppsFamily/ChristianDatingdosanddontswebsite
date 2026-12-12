/* data.jsx: static example posts for marketing pages, plus daily word content.
   EXAMPLE_POSTS is illustration only. It appears on the landing page and the
   sign-in sidebar and is never mixed into the real Table. */

const EXAMPLE_POSTS = [
  {
    id: 'p1',
    name: 'Marcus',
    location: 'Texas',
    time: '3 hours ago',
    stage: 'seeking',
    category: 'prayer',
    body: "Please pray for discernment. I've been talking to someone for 3 months and I genuinely don't know if God is saying go forward or walk away. I want to honor Him either way.",
    reactions: { praying: 24, with_you: 11, amen: 17 },
    userReaction: null,
    replies: [
      { id: 'p1r1', name: 'Hannah', location: 'Texas', stage: 'engaged', time: '2h ago',
        body: "Praying with you, Marcus. The fact that you're asking is the prayer. James 1:5. He gives wisdom generously.",
        reactions: { praying: 8, with_you: 4, amen: 12 }, userReaction: null },
      { id: 'p1r2', name: 'Andre', location: 'Atlanta', stage: 'dating', time: '2h ago',
        body: "Brother, I went through the exact same season last year. What helped me: stop asking 'is this the one' and start asking 'is this who God is forming me alongside right now.' Different question, clearer answer.",
        reactions: { praying: 14, with_you: 22, amen: 31 }, userReaction: 'amen' },
      { id: 'p1r3', name: 'Joy', location: 'Houston', stage: 'starting', time: '1h ago',
        body: "Walk away looks like grief at first. Go forward looks like peace under the pressure. Pray for the difference between relief and peace. They feel similar but aren't.",
        reactions: { praying: 19, with_you: 7, amen: 26 }, userReaction: null },
      { id: 'p1r4', name: 'Sam', location: 'Dallas', stage: 'seeking', time: '38m ago',
        body: "Lifting you up tonight.", reactions: { praying: 3, with_you: 1, amen: 0 }, userReaction: null },
      { id: 'p1r5', name: 'Bethany', location: 'Austin', stage: 'engaged', time: '12m ago',
        body: "Talking to my fiancé about this thread. We're both praying for you.",
        reactions: { praying: 6, with_you: 4, amen: 2 }, userReaction: null },
    ],
  },
  {
    id: 'p2',
    name: 'Diane',
    location: 'Georgia',
    time: '4 hours ago',
    stage: 'starting',
    category: 'praise',
    body: "PRAISE REPORT: I finally had the boundary conversation I'd been avoiding for weeks. God gave me the words. He is so faithful.",
    reactions: { praying: 8, with_you: 41, amen: 28 },
    userReaction: 'amen',
    replies: [
      { id: 'p2r1', name: 'Rachel', location: 'Ontario', stage: 'starting', time: '3h ago',
        body: "This is huge, Diane. The conversation IS the answered prayer. Amen.",
        reactions: { praying: 2, with_you: 11, amen: 18 }, userReaction: 'amen' },
      { id: 'p2r2', name: 'Mary', location: 'Florida', stage: 'engaged', time: '2h ago',
        body: "Saved this to remind myself for my own hard conversation tomorrow. Thank you for the courage.",
        reactions: { praying: 4, with_you: 9, amen: 3 }, userReaction: null },
      { id: 'p2r3', name: 'Kayla', location: 'Tennessee', stage: 'starting', time: '50m ago',
        body: "He gives us the words when we stop rehearsing them. So glad you spoke.",
        reactions: { praying: 1, with_you: 7, amen: 5 }, userReaction: null },
    ],
  },
  {
    id: 'p3',
    name: 'James',
    location: 'Illinois',
    time: 'Yesterday',
    stage: 'engaged',
    category: 'word',
    body: 'This verse stopped me today: "Do not be yoked together with unbelievers." We are 6 months out from the wedding and re-reading 2 Corinthians 6 has been steadying. Praying for every couple wrestling with this.',
    reactions: { praying: 14, with_you: 9, amen: 33 },
    userReaction: null,
    replies: [
      { id: 'p3r1', name: 'Daniel', location: 'NC', stage: 'engaged', time: '22h ago',
        body: "Reading this with my fiancée tonight. Steadying is the right word.",
        reactions: { praying: 2, with_you: 8, amen: 14 }, userReaction: null },
      { id: 'p3r2', name: 'Esther', location: 'London', stage: 'dating', time: '14h ago',
        body: "8 months in and this question is the question. Thank you for not flinching from it.",
        reactions: { praying: 5, with_you: 11, amen: 6 }, userReaction: null },
    ],
  },
  {
    id: 'p4',
    name: 'Priya',
    location: 'New Jersey',
    time: 'Yesterday',
    stage: 'dating',
    category: 'prayer',
    body: "We've been dating 8 months and I love him. Pray for our purity and that we honor God with our boundaries, not because of fear, but because of love.",
    reactions: { praying: 56, with_you: 22, amen: 19 },
    userReaction: null,
    replies: [
      { id: 'p4r1', name: 'Naomi', location: 'Boston', stage: 'engaged', time: '20h ago',
        body: "'Not because of fear, but because of love.' That reframe carried us all the way to our wedding. Praying with you, Priya.",
        reactions: { praying: 8, with_you: 14, amen: 22 }, userReaction: 'amen' },
    ],
  },
  {
    id: 'p5',
    name: 'Tomás',
    location: 'California',
    time: '2 days ago',
    stage: 'seeking',
    category: 'wisdom',
    body: "Single brothers, stop praying for a wife while you're still avoiding the work of becoming a husband. The waiting is the workshop. I had to learn this the hard way.",
    reactions: { praying: 12, with_you: 47, amen: 91 },
    userReaction: 'amen',
    replies: [
      { id: 'p5r1', name: 'Caleb', location: 'Phoenix', stage: 'seeking', time: '1d ago',
        body: "Needed this today. Going to journal on what 'workshop' means for me this week.",
        reactions: { praying: 1, with_you: 12, amen: 8 }, userReaction: null },
      { id: 'p5r2', name: 'Anonymous', location: 'Ohio', stage: 'seeking', time: '1d ago',
        body: "Read this 3 times. Saving.", reactions: { praying: 0, with_you: 6, amen: 4 }, userReaction: null },
      { id: 'p5r3', name: 'Jordan', location: 'Denver', stage: 'dating', time: '22h ago',
        body: "My fiancée would tell you the same thing about sisters. Both sides of this. The work isn't gendered.",
        reactions: { praying: 2, with_you: 18, amen: 14 }, userReaction: null },
      { id: 'p5r4', name: 'Levi', location: 'Seattle', stage: 'seeking', time: '14h ago',
        body: "Saving this whole thread. Thank you, Tomás.",
        reactions: { praying: 1, with_you: 5, amen: 9 }, userReaction: null },
    ],
  },
  {
    id: 'p6',
    name: 'Rachel',
    location: 'Ontario',
    time: '2 days ago',
    stage: 'starting',
    category: 'prayer',
    body: "Two years since the divorce. Some days I think I'm ready to date again. Most days I think I'm just lonely. Pray for me to know the difference.",
    reactions: { praying: 84, with_you: 38, amen: 12 },
    userReaction: null,
    replies: [
      { id: 'p6r1', name: 'Diane', location: 'Georgia', stage: 'starting', time: '1d ago',
        body: "Sister. The difference shows up when you can sit with the loneliness for an hour without reaching for your phone. I'm praying you get more of those hours.",
        reactions: { praying: 16, with_you: 28, amen: 11 }, userReaction: 'with_you' },
      { id: 'p6r2', name: 'Kayla', location: 'Tennessee', stage: 'starting', time: '1d ago',
        body: "Loneliness is information, not instruction. You're allowed to be both. Praying.",
        reactions: { praying: 22, with_you: 19, amen: 8 }, userReaction: null },
    ],
  },
  {
    id: 'p7',
    name: 'Daniel',
    location: 'North Carolina',
    time: '3 days ago',
    stage: 'engaged',
    category: 'praise',
    body: "She said yes. We've prayed about this for over a year and waited to date the right way. Glory to God. Pre-marital counseling starts next week. Any verses you'd send a future husband?",
    reactions: { praying: 41, with_you: 67, amen: 124 },
    userReaction: null,
    replies: [
      { id: 'p7r1', name: 'James', location: 'Illinois', stage: 'engaged', time: '2d ago',
        body: "Ephesians 5:25-33. Slowly. Not as duty, but as the picture of Christ. Congratulations brother.",
        reactions: { praying: 6, with_you: 18, amen: 42 }, userReaction: 'amen' },
      { id: 'p7r2', name: 'Marcus', location: 'Texas', stage: 'seeking', time: '2d ago',
        body: "Glory to God. Praying for the counseling season.",
        reactions: { praying: 4, with_you: 11, amen: 16 }, userReaction: null },
      { id: 'p7r3', name: 'Esther', location: 'London', stage: 'dating', time: '1d ago',
        body: "1 Corinthians 13, but read it as a description of God's love, not a checklist of yours. That's the verse that changed us.",
        reactions: { praying: 3, with_you: 9, amen: 28 }, userReaction: null },
    ],
  },
  {
    id: 'p8',
    name: 'Esther',
    location: 'London',
    time: '3 days ago',
    stage: 'dating',
    category: 'prayer',
    body: "Walking through the 'meet the family' season. He's from a very different church background. Pray that grace would lead every conversation this weekend.",
    reactions: { praying: 31, with_you: 19, amen: 8 },
    userReaction: null,
    replies: [],
  },
  {
    id: 'p9',
    name: 'Anonymous',
    location: 'Texas',
    time: '4 days ago',
    stage: 'seeking',
    category: 'prayer',
    body: "I'm tired of being told I just need to 'work on myself' while I wait. I AM working on myself. I also want a partner. Both can be true. Pray that I keep both hands open.",
    reactions: { praying: 102, with_you: 78, amen: 33 },
    userReaction: null,
    replies: [
      { id: 'p9r1', name: 'Anonymous', location: 'Florida', stage: 'seeking', time: '3d ago',
        body: "Both hands open is the prayer. Saying that with you tonight.",
        reactions: { praying: 14, with_you: 9, amen: 6 }, userReaction: null },
    ],
  },
  {
    id: 'p10',
    name: 'Kayla',
    location: 'Tennessee',
    time: '5 days ago',
    stage: 'starting',
    category: 'wisdom',
    body: "To anyone newly widowed: there is no timeline. People will offer one. Politely return it. God is not in a rush, and neither are you.",
    reactions: { praying: 56, with_you: 142, amen: 67 },
    userReaction: 'with_you',
    replies: [
      { id: 'p10r1', name: 'Rachel', location: 'Ontario', stage: 'starting', time: '4d ago',
        body: "Politely return it. Yes. Yes.",
        reactions: { praying: 2, with_you: 31, amen: 12 }, userReaction: 'with_you' },
      { id: 'p10r2', name: 'Anonymous', location: 'UK', stage: 'starting', time: '3d ago',
        body: "Six months out. Needed this.",
        reactions: { praying: 18, with_you: 14, amen: 4 }, userReaction: null },
    ],
  },
];

/* Daily Word entries, rotate by day of year so it feels fresh */
const DAILY_WORDS = [
  {
    type: 'VERSE',
    body: "“Be still, and know that I am God; I will be exalted among the nations, I will be exalted in the earth.”",
    reference: 'Psalm 46:10',
    translation: 'NIV',
    reflection: "Stillness is not doing nothing. It is choosing to stop forcing an answer and let God be God while you wait.",
  },
  {
    type: 'VERSE',
    body: "“Above all else, guard your heart, for everything you do flows from it.”",
    reference: 'Proverbs 4:23',
    translation: 'NIV',
    reflection: "Guarding is active. It is not a wall. It is a watchful gate. What you let through becomes what flows out into the relationships you build.",
  },
  {
    type: 'DEVOTIONAL',
    body: "Love is patient because love is sure. It is not in a hurry to prove itself. If you find yourself rushing to certainty, ask: am I trusting God, or trying to manage Him?",
    reference: '1 Corinthians 13, meditation',
    translation: 'Reflection',
    reflection: "Today, name one place you've been impatient with God's timing. Bring it to Him plainly. He can hold honesty better than you can hold pretending.",
  },
  {
    type: 'WISDOM',
    body: "The right person at the wrong time is still the wrong timing. God's gifts come with His timing already attached. Waiting is not wasted time.",
    reference: 'A pastoral note',
    translation: 'Devotional',
    reflection: "Where are you tempted to force a 'yes' you sense is a 'not yet'?",
  },
];

/* Weekly prompts by stage */
const WEEKLY_QUESTION_TITLE = 'Weekly Question';
const WEEKLY_PROMPTS = {
  seeking: {
    title: 'This week\'s prompt',
    question: 'What would your life look like if you trusted God\'s timing for one full month, with no swiping, no checking?',
  },
  dating: {
    title: 'This week\'s prompt',
    question: 'Name one boundary you and your partner have grown into this year. Where did the grace come from?',
  },
  engaged: {
    title: 'This week\'s prompt',
    question: 'What does it mean to lead a household together, not above, not behind, but beside?',
  },
  starting: {
    title: 'This week\'s prompt',
    question: 'What did God give back to you this week that grief had taken? Name it, however small.',
  },
};

/* ================================================================
   SUPABASE DATA LAYER
   The Table is read from Supabase for signed-in members only.
   The published Daily Word comes from the same dated rows on web and mobile.
   ================================================================ */

const _emptyCounts = () => ({ praying: 0, with_you: 0, amen: 0 });

const COMMUNITY_PAGE_SIZE = 16;
const INITIAL_REPLIES = 2;
const REPLY_PAGE_SIZE = 10;
const REACTION_KINDS = ['with_you', 'praying', 'amen'];
const reactionSelection = relation => [
  ...REACTION_KINDS.map(kind => `count_${kind}:${relation}(count)`),
  `my_reaction:${relation}(kind)`,
].join(',');

function filterReactions(query, userId, parent = '') {
  for (const kind of REACTION_KINDS) query = query.eq(`${parent}count_${kind}.kind`, kind);
  return query.eq(`${parent}my_reaction.user_id`, userId);
}

function readCommunityItem(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    stage: row.stage,
    time: timeAgo(row.created_at),
    created_at: row.created_at,
    body: row.body,
    reactions: Object.fromEntries(REACTION_KINDS.map(kind => [kind, row[`count_${kind}`]?.[0]?.count || 0])),
    userReaction: row.my_reaction?.[0]?.kind || null,
  };
}

function communityCursor(row) {
  return row && { id: row.id, at: row.created_at };
}

function afterCommunityCursor(query, cursor, op) {
  return cursor ? query.or(`created_at.${op}."${cursor.at}",and(created_at.eq."${cursor.at}",id.${op}.${cursor.id})`) : query;
}

async function dbFetchPosts(userId, { wordId, filter = 'all', cursor = null, table = false }) {
  const replyFields = `id,user_id,name,stage,body,created_at,${reactionSelection('reply_reactions')}`;
  let query = sb.from('community_posts').select(
    `id,user_id,name,stage,category,daily_word_id,body,created_at,${reactionSelection('post_reactions')},replies_total:post_replies(count),reply_preview:post_replies(${replyFields})`,
    cursor ? {} : { count: 'exact' },
  );
  query = filterReactions(filterReactions(query, userId), userId, 'reply_preview.');
  if (wordId) query = query.eq('daily_word_id', wordId);
  else if (filter === 'word') query = query.or('daily_word_id.not.is.null,category.eq.word');
  else if (filter !== 'all') query = query.eq('stage', filter);
  const { data, count, error } = await afterCommunityCursor(query, cursor, 'lt')
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .order('created_at', { referencedTable: 'reply_preview', ascending: true })
    .order('id', { referencedTable: 'reply_preview', ascending: true })
    .limit(INITIAL_REPLIES, { referencedTable: 'reply_preview' })
    .limit(COMMUNITY_PAGE_SIZE + 1);
  if (error) throw error;
  const rows = (data || []).slice(0, COMMUNITY_PAGE_SIZE);
  const items = rows.map(row => ({
    ...readCommunityItem(row),
    category: row.category,
    daily_word_id: row.daily_word_id,
    replyCount: row.replies_total?.[0]?.count || 0,
    replies: (row.reply_preview || []).map(readCommunityItem),
    replyCursor: communityCursor(row.reply_preview?.at(-1)),
  }));
  const conversations = table ? await dbFetchTableConversations(items.map(item => item.id)) : null;
  return {
    items: conversations ? items.map(item => ({ ...item, ...conversations.get(item.id) })) : items,
    nested: !!conversations,
    total: count ?? rows.length,
    next: data?.length > COMMUNITY_PAGE_SIZE ? communityCursor(rows.at(-1)) : null,
  };
}

function readTableComment(row) {
  const replies = (row.nested_preview || []).map(readTableComment);
  return {
    ...readCommunityItem(row),
    reactions: { with_you: Number(row.with_you), praying: Number(row.praying), amen: Number(row.amen) },
    userReaction: row.my_reaction || null,
    replies, replyCount: Number(row.nested_count) || 0, replyCursor: communityCursor(replies.at(-1)),
  };
}

async function dbFetchTableConversations(postIds, parentId = null, cursor = null, limit = INITIAL_REPLIES) {
  const { data, error } = await sb.rpc('get_table_conversations', {
    p_post_ids: postIds, p_parent_id: parentId, p_after_at: cursor?.at || null,
    p_after_id: cursor?.id || null, p_limit: limit,
  });
  if (error && ['PGRST202', '42883'].includes(error.code)) return null;
  if (error) throw error;
  return new Map((data || []).map(row => {
    const replies = row.items.map(readTableComment);
    return [row.post_id, { replyCount: Number(row.total), replies, replyCursor: communityCursor(replies.at(-1)) }];
  }));
}

async function dbFetchReplies(userId, postId, cursor) {
  const query = filterReactions(sb.from('post_replies')
    .select(`id,user_id,name,stage,body,created_at,${reactionSelection('reply_reactions')}`)
    .eq('post_id', postId), userId);
  const { data, error } = await afterCommunityCursor(query, cursor, 'gt')
    .order('created_at', { ascending: true }).order('id', { ascending: true }).limit(REPLY_PAGE_SIZE);
  if (error) throw error;
  return { items: data.map(readCommunityItem), cursor: communityCursor(data.at(-1)) };
}

async function dbReportCommunityItem({ postId, replyId, userId }) {
  const { error } = await sb.from('flagged_posts').insert(replyId
    ? { reply_id: replyId, user_id: userId }
    : { post_id: postId, user_id: userId });
  return !error;
}

async function dbWeeklyPromptLike(promptId, liked) {
  const { data, error } = liked === undefined
    ? await sb.rpc('get_weekly_prompt_like', { p_prompt_id: promptId })
    : await sb.rpc('set_weekly_prompt_like', { p_prompt_id: promptId, p_liked: liked });
  if (error) throw error;
  if (!data?.[0]) throw new Error('This question is unavailable.');
  return { count: Number(data[0].like_count), liked: data[0].liked };
}

// The signed-in test route displays this devotional with the existing Proverbs 4:23 reading.
const DEVOTIONAL_PREVIEW = {
  id: '25173080-0c3d-4ebf-9ea6-a00a87a637a1',
  devotional_title: 'Guard your heart with wisdom.',
  devotional_body: [
    "Guarding your heart doesn't mean closing yourself off to love. It means being intentional about what you allow to shape your thoughts, emotions and decisions.",
    'In every season of relationships, excitement can sometimes move faster than wisdom. God invites us to slow down, seek His direction and recognize the difference between what we desire and what is good for us.',
    'Today, consider whether your choices are being led by your emotions or grounded in your faith. You can love openly while still walking in discernment.',
  ].join('\n\n'),
};

/* Both clients use the UTC publishing day and the same tie breakers. */
async function dbFetchDailyWord(id = null) {
  if (!sb) return null;
  const published = typeof sb.rpc === 'function' ? await sb.rpc('get_published_daily_word', { p_id: id }) : { error: { code: 'PGRST202' } };
  if (!published.error) return (Array.isArray(published.data) ? published.data[0] : published.data) || null;
  if (!['PGRST202', '42883'].includes(published.error.code)) throw published.error;
  const today = utcDateString();
  let query = sb.from('daily_words').select('id,date,type,body,reference,translation,reflection').lte('date', today);
  if (id) query = query.eq('id', id);
  const { data, error } = await query
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

const dailyWordShare = {
  word: null,
  loading: true,
  failed: false,
  request: 0,
  listeners: new Set(),
};

function publishDailyWord(next) {
  Object.assign(dailyWordShare, next);
  dailyWordShare.listeners.forEach((listener) => listener({
    word: dailyWordShare.word,
    loading: dailyWordShare.loading,
    failed: dailyWordShare.failed,
  }));
}

async function loadSharedDailyWord(force = false) {
  if (dailyWordShare.loading && dailyWordShare.request && !force) return;
  const request = ++dailyWordShare.request;
  publishDailyWord({ loading: true, failed: false });
  try {
    const word = await dbFetchDailyWord();
    if (request !== dailyWordShare.request) return;
    publishDailyWord({ word, loading: false, failed: false });
  } catch (error) {
    console.error('[data] dbFetchDailyWord', error);
    if (request !== dailyWordShare.request) return;
    publishDailyWord({ loading: false, failed: true });
  }
}

function useDailyWord(enabled = true) {
  const [state, setState] = React.useState({
    word: dailyWordShare.word,
    loading: dailyWordShare.loading,
    failed: dailyWordShare.failed,
  });
  React.useEffect(() => {
    if (!enabled) return;
    const listener = next => setState(next);
    dailyWordShare.listeners.add(listener);
    loadSharedDailyWord(!dailyWordShare.word);
    const onFocus = () => { if (!dailyWordShare.loading) loadSharedDailyWord(true); };
    const timer = setInterval(() => { if (!document.hidden) onFocus(); }, 60_000);
    window.addEventListener('focus', onFocus);
    return () => {
      dailyWordShare.listeners.delete(listener);
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled]);
  return state;
}

function useLinkedDailyWord(id) {
  const [record, setRecord] = React.useState(null);
  const [retry, setRetry] = React.useState(0);
  React.useEffect(() => {
    if (!id) return;
    let active = true;
    setRecord({ id, word: null, loading: true, failed: false });
    dbFetchDailyWord(id).then(word => {
      if (active) setRecord({ id, word, loading: false, failed: false });
    }).catch(error => {
      console.error('[data] linked Daily Word', error);
      if (active) setRecord({ id, word: null, loading: false, failed: true });
    });
    return () => { active = false; };
  }, [id, retry]);
  return { ...(record?.id === id ? record : { word: null, loading: true, failed: false }), retry: () => setRetry(n => n + 1) };
}


function formatWordDate(date) {
  return new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

function savedWordKey(word) {
  return word.id || word.reference;
}

async function shareDailyWord(readingId, reading = null) {
  const url = reading && !readingId ? null : new URL(readingId ? '/daily-word?reading=' + encodeURIComponent(readingId) : '/daily-word', window.location.origin).href;
  const text = reading ? [reading.body, [reading.reference, reading.translation].filter(Boolean).join(' · '), reading.devotional_title].filter(Boolean).join('\n\n') : '';
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Daily Word', ...(text && { text }), ...(url && { url }) });
    } else {
      await navigator.clipboard.writeText([text, url].filter(Boolean).join('\n\n'));
      return text ? 'Reading copied' : 'Link copied';
    }
  } catch (error) {
    if (error.name !== 'AbortError') return 'You can copy the link from the Daily Word page.';
  }
}

/* Insert a new post and return it in card shape. */
async function dbCreatePost({ userId, name, location, stage, category, body, dailyWordId = null }) {
  if (!sb) return null;
  const row = { user_id: userId, name, location, stage, category, body };
  if (dailyWordId) row.daily_word_id = dailyWordId;
  const { data, error } = await sb
    .from('community_posts')
    .insert(row)
    .select().single();
  if (error) { console.error('[data] dbCreatePost', error); return { error }; }
  return {
    id: data.id,
    user_id: data.user_id || userId,
    name: data.name,
    location: data.location,
    time: timeAgo(data.created_at),
    created_at: data.created_at,
    stage: data.stage,
    category: data.category,
    daily_word_id: data.daily_word_id || null,
    body: data.body,
    reactions: _emptyCounts(),
    userReaction: null,
    replies: [],
    replyCount: 0,
    replyCursor: null,
  };
}

async function dbUpdatePost({ userId, id, body }) {
  if (!sb || !userId || !isUuid(id)) return { ok: false, error: { message: 'Could not update that post.' } };
  const trimmed = String(body || '').trim();
  if (!trimmed) return { ok: false, error: { message: 'Write something before saving.' } };
  const { data, error } = await sb
    .from('community_posts')
    .update({ body: trimmed })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id,body')
    .maybeSingle();
  if (error) { console.error('[data] dbUpdatePost', error); return { ok: false, error }; }
  if (!data) return { ok: false, error: { message: 'Could not update that post.' } };
  return { ok: true, id: data.id, body: data.body };
}

async function dbDeletePost({ userId, id }) {
  if (!sb || !userId || !isUuid(id)) return { ok: false, error: { message: 'Could not delete that post.' } };
  const { data, error } = await sb
    .from('community_posts')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();
  if (error) { console.error('[data] dbDeletePost', error); return { ok: false, error }; }
  if (!data) return { ok: false, error: { message: 'Could not delete that post.' } };
  return { ok: true, id: data.id };
}

async function dbFetchSavedWords(userId) {
  if (!sb || !userId) return null;
  const { data, error } = await sb
    .from('saved_words')
    .select('word_id,created_at,word:daily_words(id,date,type,body,reference,translation,reflection)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) { console.error('[data] dbFetchSavedWords', error); return null; }
  return (data || []).map((row) => row.word).filter(Boolean);
}

async function dbToggleSavedWord({ userId, word, saved }) {
  if (!sb || !userId || !word?.id) return { ok: false };
  if (saved) {
    const { error } = await sb.from('saved_words').delete().eq('user_id', userId).eq('word_id', word.id);
    if (error) { console.error('[data] dbToggleSavedWord delete', error); return { ok: false, error }; }
  } else {
    const { error } = await sb.from('saved_words').upsert({ user_id: userId, word_id: word.id }, {
      onConflict: 'user_id,word_id', ignoreDuplicates: true,
    });
    if (error) { console.error('[data] dbToggleSavedWord insert', error); return { ok: false, error }; }
  }
  return { ok: true };
}

function utcDateString(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isUuid(value) {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function mapJournalRow(row) {
  return {
    id: row.id,
    q: row.prompt_text,
    text: row.body,
    date: row.entry_date || (row.created_at || '').slice(0, 10),
    daily_word_id: row.daily_word_id || null,
    source: row.source || (row.daily_word_id ? 'daily_word' : 'weekly'),
    prompt_id: row.prompt_id || null,
    confirmed: true,
  };
}

async function dbFetchJournalEntries(userId, isCurrent) {
  if (!sb || !userId || !isCurrent()) return null;
  const { data, error } = await sb
    .from('reflections')
    .select('id,prompt_id,daily_word_id,prompt_text,body,entry_date,source,created_at,updated_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (!isCurrent()) return null;
  if (error) { console.error('[data] dbFetchJournalEntries', error); return null; }
  return (data || []).map(mapJournalRow);
}

async function reflectionWriter(userId, isCurrent) {
  if (!sb || !isCurrent()) return null;
  const { data: { session } } = await sb.auth.getSession();
  if (session?.user?.id !== userId || !isCurrent()) return null;
  return { table: sb.from('reflections'), authorization: `Bearer ${session.access_token}` };
}

const journalAccountChanged = () => ({ ok: false, error: { message: 'Your account changed. Open Journal again to continue.' } });

async function dbSaveJournalEntry({
  userId,
  isCurrent,
  promptText,
  body,
  dailyWordId = null,
  promptId = null,
  source = 'weekly',
  entryDate = null,
  id = null,
}) {
  if (!sb || !userId) return { ok: false, error: { message: 'Sign in to save your journal.' } };
  const trimmed = String(body || '').trim();
  if (!trimmed) return { ok: false, error: { message: 'Write something before saving.' } };
  if (trimmed.length > 20000) {
    return { ok: false, error: { message: 'That entry is too long. Shorten it a little and try again.' } };
  }
  const writer = await reflectionWriter(userId, isCurrent);
  if (!writer) return journalAccountChanged();

  // Updates must return a row; zero-row success means the entry was missing or not owned.
  if (id) {
    if (!isUuid(id)) return { ok: false, error: { message: 'This draft has not been saved to your account yet.' } };
    const patch = {
      body: trimmed,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await writer.table
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('id,prompt_id,daily_word_id,prompt_text,body,entry_date,source,created_at,updated_at')
      .setHeader('Authorization', writer.authorization)
      .maybeSingle();
    if (!isCurrent()) return journalAccountChanged();
    if (error) { console.error('[data] dbSaveJournalEntry update', error); return { ok: false, error }; }
    if (!data) return { ok: false, error: { message: 'Could not update that entry.' } };
    return { ok: true, entry: mapJournalRow(data) };
  }

  // Let Postgres use its UTC default when the client has no ISO calendar date.
  const row = {
    prompt_text: promptText || 'Reflection',
    body: trimmed,
    daily_word_id: dailyWordId || null,
    prompt_id: promptId || null,
    source: source || (dailyWordId ? 'daily_word' : 'weekly'),
  };
  if (isIsoDate(entryDate)) row.entry_date = entryDate;

  const { data, error } = await writer.table
    .insert(row)
    .select('id,prompt_id,daily_word_id,prompt_text,body,entry_date,source,created_at,updated_at')
    .setHeader('Authorization', writer.authorization)
    .single();
  if (!isCurrent()) return journalAccountChanged();
  if (error) { console.error('[data] dbSaveJournalEntry insert', error); return { ok: false, error }; }
  return { ok: true, entry: mapJournalRow(data) };
}

async function dbDeleteJournalEntry({ userId, id, isCurrent }) {
  if (!sb || !userId || !isUuid(id)) return { ok: false, error: { message: 'Could not delete that entry.' } };
  const writer = await reflectionWriter(userId, isCurrent);
  if (!writer) return journalAccountChanged();
  const { data, error } = await writer.table
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .setHeader('Authorization', writer.authorization)
    .maybeSingle();
  if (!isCurrent()) return journalAccountChanged();
  if (error) { console.error('[data] dbDeleteJournalEntry', error); return { ok: false, error }; }
  if (!data) return { ok: false, error: { message: 'Could not delete that entry.' } };
  return { ok: true, id: data.id };
}

function usePublishingDay() {
  const [day, setDay] = React.useState(utcDateString);
  React.useEffect(() => {
    let timer;
    const refresh = () => {
      setDay(utcDateString());
      clearTimeout(timer);
      timer = setTimeout(refresh, 86_400_000 - Date.now() % 86_400_000);
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => { clearTimeout(timer); window.removeEventListener('focus', refresh); };
  }, []);
  return day;
}

async function dbFetchWeeklyPrompt(stage, today = utcDateString()) {
  if (!sb) return null;
  const { data, error } = await sb.rpc('get_weekly_prompt', { p_date: today });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  const monday = new Date(today + 'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  return row?.id && row.stage === stage && row.week_start >= utcDateString(monday) && row.week_start <= today
    ? row : null;
}

async function dbFetchDailyGuidance(day) {
  if (!sb) return null;
  const { data, error } = await sb.from('daily_guidance')
    .select('publish_on,do_headline,do_guidance,do_scripture,dont_headline,dont_guidance,dont_scripture')
    .eq('publish_on', day).order('stage', { nullsFirst: false }).limit(1).maybeSingle();
  if (['PGRST205', '42P01'].includes(error?.code)) return null;
  if (error) throw error;
  return data;
}

function readLocalJournalBackup(user) {
  if (!user?.id) return [];
  try {
    const raw = localStorage.getItem(`cddd:entries:${user.id}`);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && String(entry.text || '').trim())
      .map((entry, index) => ({
        id: entry.id || `local-${user.id}-${index}`,
        q: entry.q || 'Reflection',
        text: String(entry.text).trim(),
        date: entry.date || null,
        daily_word_id: entry.daily_word_id || null,
        source: entry.source || (entry.daily_word_id ? 'daily_word' : 'weekly'),
        prompt_id: entry.prompt_id || null,
        confirmed: false,
      }));
  } catch (e) {
    console.error('[data] readLocalJournalBackup', e);
    return [];
  }
}

function mergeJournalLists(cloudEntries, localBackup) {
  const confirmed = Array.isArray(cloudEntries) ? cloudEntries.map((entry) => ({ ...entry, confirmed: true })) : [];
  const confirmedIds = new Set(confirmed.map((entry) => entry.id).filter(isUuid));
  const drafts = (localBackup || []).filter((entry) => {
    if (!entry?.text) return false;
    if (isUuid(entry.id) && confirmedIds.has(entry.id)) return false;
    // Already represented by an identical confirmed cloud row.
    return !confirmed.some((cloud) => (
      cloud.text === entry.text
      && cloud.q === entry.q
      && (!entry.daily_word_id || cloud.daily_word_id === entry.daily_word_id)
    ));
  });
  return { entries: confirmed, drafts };
}

function readLocalSavedWords(user) {
  const imported = new Set(loadJson(storageKey(user, 'saved-word-imported'), []));
  const pending = loadJson(storageKey(user, 'saved-word-pending'), []);
  const details = loadJson(storageKey(user, 'saved-word-details'), []).filter(word => word?.id || word?.reference);
  const legacy = loadJson(storageKey(user, 'saved'), [])
    .filter(key => typeof key === 'string' && key.trim())
    .filter(key => !details.some(word => word.id === key || word.reference === key))
    .map(key => isUuid(key) ? { id: key } : DAILY_WORDS.find(word => word.reference === key) || { reference: key });
  return [...new Map([
    ...[...legacy, ...details].filter(word => !imported.has(savedWordKey(word))),
    ...pending.filter(word => word?.id || word?.reference),
  ].map(word => [savedWordKey(word), word])).values()];
}

function finishSavedWordImport(user, key) {
  const importedKey = storageKey(user, 'saved-word-imported');
  const pendingKey = storageKey(user, 'saved-word-pending');
  if (saveJson(importedKey, [...new Set([...loadJson(importedKey, []), key])])) {
    saveJson(pendingKey, loadJson(pendingKey, []).filter(word => savedWordKey(word) !== key));
  }
}

async function migrateLocalSavedWords(user, cloudWords, isCurrent) {
  const synced = new Map(cloudWords.map(word => [word.id, word]));
  for (const local of readLocalSavedWords(user)) {
    if (!isCurrent()) break;
    const key = savedWordKey(local);
    let query = sb.from('daily_words').select('id,date,type,body,reference,translation,reflection');
    query = local.id ? query.eq('id', local.id) : query.eq('reference', local.reference);
    const { data, error } = await query.limit(2);
    if (!isCurrent()) break;
    if (error || data?.length !== 1 || data[0].date > utcDateString()) continue;
    const word = data[0];
    if (!synced.has(word.id)) {
      const result = await dbToggleSavedWord({ userId: user.id, word, saved: false });
      if (!isCurrent()) break;
      if (!result.ok) continue;
      synced.set(word.id, word);
    }
    finishSavedWordImport(user, key);
  }
  return [...synced.values()];
}

/* Insert a reply and return it in reply shape. */
async function dbCreateReply({ postId, parentId, userId, name, location, stage, body }) {
  if (!sb) return null;
  const { data, error } = await sb
    .from('post_replies')
    .insert({ post_id: postId, user_id: userId, name, location, stage, body, ...(parentId ? { parent_reply_id: parentId } : {}) })
    .select().single();
  if (error) { console.error('[data] dbCreateReply', error); return null; }
  return {
    id: data.id,
    user_id: data.user_id || userId,
    name: data.name,
    location: data.location,
    stage: data.stage,
    time: timeAgo(data.created_at),
    created_at: data.created_at,
    body: data.body,
    reactions: _emptyCounts(),
    userReaction: null,
  };
}

async function dbUpdateReply({ userId, id, body }) {
  if (!sb || !userId || !isUuid(id)) return { ok: false, error: { message: 'Could not update that reply.' } };
  const trimmed = String(body || '').trim();
  if (!trimmed) return { ok: false, error: { message: 'Write something before saving.' } };
  const { data, error } = await sb
    .from('post_replies')
    .update({ body: trimmed })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id,body')
    .maybeSingle();
  if (error) { console.error('[data] dbUpdateReply', error); return { ok: false, error }; }
  if (!data) return { ok: false, error: { message: 'Could not update that reply.' } };
  return { ok: true, id: data.id, body: data.body };
}

async function dbDeleteReply({ userId, id }) {
  if (!sb || !userId || !isUuid(id)) return { ok: false, error: { message: 'Could not delete that reply.' } };
  const { data, error } = await sb
    .from('post_replies')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();
  if (error) { console.error('[data] dbDeleteReply', error); return { ok: false, error }; }
  if (!data) return { ok: false, error: { message: 'Could not delete that reply.' } };
  return { ok: true, id: data.id };
}

/* A viewer has one historical reaction per item. Preserve the stored kinds. */
async function dbSetCommunityReaction({ postId, replyId, userId, kind, selected }) {
  const idColumn = replyId ? 'reply_id' : 'post_id';
  const table = sb.from(replyId ? 'reply_reactions' : 'post_reactions');
  const key = { [idColumn]: replyId || postId, user_id: userId };
  const { error } = selected
    ? await table.upsert({ ...key, kind }, { onConflict: `${idColumn},user_id` })
    : await table.delete().match({ ...key, kind });
  return !error;
}

Object.assign(window, {
  EXAMPLE_POSTS, DAILY_WORDS, WEEKLY_PROMPTS,
  dbFetchPosts, dbFetchDailyWord, useDailyWord, formatWordDate, savedWordKey, shareDailyWord,
  dbCreatePost, dbUpdatePost, dbDeletePost, dbCreateReply, dbUpdateReply, dbDeleteReply,
  dbFetchSavedWords, dbToggleSavedWord, dbFetchJournalEntries, dbSaveJournalEntry, dbDeleteJournalEntry,
  dbFetchWeeklyPrompt, migrateLocalSavedWords, readLocalJournalBackup, mergeJournalLists,
  utcDateString, isIsoDate, isUuid,
});
