/* member.jsx — authenticated experience */
function AppShell({ user, route, onNav, children }) {
  const [menu, setMenu] = useState(false);
  const checklist = useSharedChecklist(user.id, route === 'checklist');
  useEffect(() => {
    if (!menu) return;
    const h = () => setMenu(false);
    const k = e => e.key === 'Escape' && setMenu(false);
    window.addEventListener('click', h); window.addEventListener('keydown', k);
    return () => { window.removeEventListener('click', h); window.removeEventListener('keydown', k); };
  }, [menu]);
  const tabs = [
    ['word', 'Daily Word', 'book-open'],
    ['table', 'The Table', 'users'],
    ['checklist', 'Do’s & Don’ts', 'check'],
    ['journal', 'Journal', 'pen-line'],
    ['library', 'Library', 'library'],
  ];
  const cur = route === 'dashboard' ? 'table' : route;
  return (
    <div className="app-body">
      <header className="app-top">
        <div className="wrap">
          <Brand onClick={() => onNav('word')} size={38} />
          <nav className="app-tabs" aria-label="Primary">
            {tabs.map(([id, l, ic]) => <button key={id} className="app-tab" aria-current={cur === id ? 'page' : undefined} onClick={() => onNav(id)}><Icon name={ic} />{l}</button>)}
          </nav>
          <div className="app-right" onClick={e => e.stopPropagation()}>
            <button className="avatar" aria-haspopup="menu" aria-expanded={menu} aria-label="Account menu" onClick={() => setMenu(!menu)}>{(user.name || 'Y')[0]}</button>
            {menu && (
              <div className="menu" role="menu">
                <div className="menu-head"><b>{user.name}</b><span>{(STAGES[user.stage] || STAGES.seeking).label} · {user.is_premium ? (user.subscription_status === 'trialing' ? 'Pro, free trial' : 'Pro') : 'Free member'}</span></div>
                <button role="menuitem" onClick={() => onNav('word')}><Icon name="book-open" />Daily Word</button>
                <button role="menuitem" onClick={() => { setMenu(false); onNav('onboarding'); }}><Icon name="compass" />Change stage</button>
                {user.is_premium || user.has_billing
                  ? <button role="menuitem" onClick={() => window.dispatchEvent(new CustomEvent('cddd:billing'))}><Icon name="credit-card" />Manage billing</button>
                  : <button role="menuitem" onClick={() => window.dispatchEvent(new CustomEvent('cddd:subscribe', { detail: { plan: 'annual' } }))}><Icon name="credit-card" />Start free trial</button>}
                <button role="menuitem" onClick={() => onNav('signout')}><Icon name="log-out" />Sign out</button>
              </div>
            )}
          </div>
        </div>
      </header>
      {children}
      {route === 'checklist' && <ChecklistPage stage={user.stage} accountId={user.id} checklist={checklist} />}
      <nav className="tabbar tabbar-five" aria-label="Primary">
        {tabs.map(([id, l, ic]) => <button key={id} aria-current={cur === id ? 'page' : undefined} onClick={() => onNav(id)}><Icon name={ic} />{l}</button>)}
      </nav>
    </div>
  );
}

function DailyWordStatus({ loading, failed }) {
  if (loading) return <p className="hint" role="status">Loading the Daily Word…</p>;
  const sample = DAILY_WORDS[0];
  return (
    <section className="word-card" aria-label="Sample reading">
      <p className="hint" role="status">{failed ? 'Could not load the Daily Word. Try refreshing.' : 'There is no published Daily Word yet.'}</p>
      <p className="type">Sample reading</p>
      <blockquote>{sample.body}</blockquote>
      <p className="word-ref"><b>{sample.reference}</b> · {sample.translation}</p>
    </section>
  );
}

function WordCard({ word, saved, onSave, onOpen, onShare, onReflect }) {
  return (
    <section className="word-card" aria-label="Daily Word">
      <div className="top"><span className="type">{word.type}</span><button className="open" onClick={onOpen}>Daily Word <Icon name="arrow-up-right" /></button></div>
      <blockquote>{word.body}</blockquote>
      <p className="word-ref"><b>{word.reference}</b>{word.translation && <> · {word.translation}</>}</p>
      {word.reflection && <p className="refl">{word.reflection}</p>}
      <div className="acts">
        <button className="ghost" aria-pressed={saved} onClick={onSave}><Icon name="bookmark" />{saved ? 'Saved' : 'Save'}</button>
        <button className="ghost" onClick={onShare}><Icon name="share" />Share</button>
        {onReflect && <button className="ghost" onClick={onReflect}><Icon name="pen-line" />Reflect in Journal</button>}
      </div>
    </section>
  );
}

function PromptCard({ stage, onJournal }) {
  const s = STAGES[stage];
  return (
    <section className="prompt-card" data-s={stage}>
      <span className="lbl"><Icon name={s.icon} />Weekly prompt · {s.label}</span>
      <h3>{WEEKLY_PROMPTS[stage].question}</h3>
      <button className="btn btn-ink btn-sm" onClick={onJournal}><Icon name="pen-line" />Answer in your journal</button>
    </section>
  );
}

function AppCard() {
  return (
    <section className="app-card">
      <span className="ico"><Icon name="smartphone" /></span>
      <h3>Take it with you</h3>
      <p>The Christian Dating Do's &amp; Don'ts app delivers your daily verse and prayer wall.</p>
      <div className="note">Use your website account to sign in to the shared app.</div>
      <a className="btn btn-line btn-sm btn-block" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">Download free app <Icon name="arrow-up-right" /></a>
    </section>
  );
}

function TablePage({ user, isPro, posts, saved, onSave, onShare, h, onNav }) {
  const [filter, setFilter] = useState('all');
  const { word, loading, failed } = useDailyWord();
  const list = filter === 'all'
    ? posts
    : filter === 'word'
      ? posts.filter(p => p.daily_word_id || p.category === 'word')
      : posts.filter(p => p.stage === filter);
  return (
    <main className="tbl" data-screen-label={isPro ? '04 The Table (Pro)' : '04 The Table (free member)'}>
      <div className="wrap">
        <div className="tbl-hello">
          <div>
            <p className="tbl-date">{todayStr()}</p>
            <h1 className="display">{greeting()}, Beloved</h1>
            <p className="tbl-stage">You're in <StageBadge stage={user.stage} />. {STAGES[user.stage].note + '.'}</p>
          </div>
        </div>
        <div className="tbl-grid">
          <div className="tbl-word">{word
            ? <WordCard
                word={word}
                saved={saved.includes(savedWordKey(word))}
                onSave={() => onSave(word)}
                onOpen={() => onNav('word')}
                onShare={onShare}
                onReflect={() => onNav('journal', { word })}
              />
            : <DailyWordStatus loading={loading} failed={failed} />}
          </div>
          <section className="tbl-feed" aria-labelledby="tbl-h">
            <div className="feed-head">
              <div>
                <h2 id="tbl-h">The Table</h2>
                <p>Lift each other up. Free members can read. Pro members can join the conversation.</p>
              </div>
            </div>
            <Filters value={filter} onChange={setFilter} />
            {isPro
              ? <Composer user={user} onSubmit={h.post} />
              : <UpgradeCard onSubscribe={h.subscribe} trialUsed={!!user.subscription_status} />}
            <div className="feed-wrap">
              <div className="feed">
                {list.map(p => (
                  <div key={p.id}>
                    <PostItem post={p} locked={!isPro} onReact={h.react} onReply={h.reply} onReplyReact={h.replyReact} />
                  </div>
                ))}
                {list.length === 0 && (
                  posts.length === 0
                    ? <div className="empty"><Icon name="message-circle" /><h3>The Table is just getting started.</h3><p>{isPro ? 'Be the first to share a prayer or a praise.' : 'Posts from members will appear here.'}</p></div>
                    : <div className="empty"><Icon name="message-circle" /><h3>Nothing in this filter yet.</h3><p>Try another filter, or check back soon.</p></div>
                )}
              </div>
            </div>
          </section>
          <aside className="tbl-extras" aria-label="This week">
            <PromptCard stage={user.stage} onJournal={() => onNav('journal')} />
            <AppCard />
            {isPro && <div className="quiet"><b>Before you open the Table</b><p>Name one person to pray for, then pause.</p></div>}
            <p className="faith">“Not by might, nor by power, but by my Spirit.”<span>(Zechariah 4:6)</span></p>
          </aside>
        </div>
      </div>
    </main>
  );
}

function WordPage({ user, isPro, posts, saved, onSave, onShare, onNav, onSubscribe, onComment }) {
  const { word, loading, failed } = useDailyWord();
  const [comment, setComment] = useState('');
  const isSaved = word && saved.includes(savedWordKey(word));
  const thread = word ? posts.filter(p => p.daily_word_id === word.id) : [];
  const submitComment = () => {
    const body = comment.trim();
    if (!word || !body || !onComment) return;
    onComment({ word, body });
    setComment('');
  };
  return (
    <main className="reader" data-screen-label="06 Daily Word">
      <div className="wrap">
        <article className="reader-col rise">
          <div className="reader-meta"><span>{word && formatWordDate(word.date)}</span><span>Daily Word</span></div>
          {word ? <>
            <div className="reader-plate">
              <span className="type">{word.type}</span>
              <blockquote>{word.body}</blockquote>
              <p className="word-ref"><b>{word.reference}</b>{word.translation && <> · {word.translation}</>}</p>
            </div>
            {word.reflection && <p className="reader-refl">{word.reflection}</p>}
            <div className="reader-acts">
              <button className="ghost" aria-pressed={isSaved} onClick={() => onSave(word)}><Icon name="bookmark" />{isSaved ? 'Saved' : 'Save'}</button>
              <button className="ghost" onClick={onShare}><Icon name="share" />Share</button>
              <button className="ghost" onClick={() => onNav('journal', { word })}><Icon name="pen-line" />Reflect in Journal</button>
            </div>
            <section className="word-comments" aria-label="Discussion">
              <h2>Discussion</h2>
              <p className="hint">Comments also appear in The Table under Daily Word.</p>
              <div className="word-comment-list">
                {thread.length === 0 && <p className="hint">Be the first to leave a word of encouragement.</p>}
                {thread.map(p => (
                  <article key={p.id} className="word-comment">
                    <header><b>{p.name}</b>{p.location ? ` · ${p.location}` : ''} · {p.time}</header>
                    <p>{p.body}</p>
                  </article>
                ))}
              </div>
              <label htmlFor="dw-comment" className="sr-only">Comment on today’s Daily Word</label>
              <textarea id="dw-comment" rows={3} value={comment} onChange={e => setComment(e.target.value)} placeholder="Share a thought on today’s Word…" />
              <button className="btn btn-primary btn-sm" disabled={!comment.trim()} onClick={submitComment}>Post comment</button>
            </section>
          </> : <DailyWordStatus loading={loading} failed={failed} />}
        </article>
        <div className="reader-next"><PromptCard stage={user.stage} onJournal={() => onNav('journal')} /></div>
      </div>
    </main>
  );
}

function JournalPage({ user, entries, journalContext, onSaveEntry, onNav }) {
  const [text, setText] = useState('');
  const s = STAGES[user.stage];
  const word = journalContext?.word || null;
  const q = word?.reflection || WEEKLY_PROMPTS[user.stage].question;
  const source = word ? 'daily_word' : 'weekly';
  return (
    <main className="journal" data-screen-label="07 Journal">
      <div className="wrap"><div className="journal-col rise">
        <button className="back" onClick={() => onNav('word')}><Icon name="arrow-left" />Daily Word</button>
        <div className="prompt-card" data-s={user.stage} style={{ background: 'none', padding: 0 }}>
          <span className="lbl">
            <Icon name={word ? 'book-open' : s.icon} />
            {word ? `Daily Word reflection · ${word.reference || 'Today'}` : `Weekly prompt · ${s.label}`}
          </span>
        </div>
        {word && <p className="hint">{todayStr()} · Linked to this Daily Word. Unsaving the word later will not delete this entry.</p>}
        <h1 className="display">{q}</h1>
        <div className="sheet">
          <label htmlFor="j-text" className="sr-only">Your journal entry</label>
          <textarea id="j-text" value={text} onChange={e => setText(e.target.value)} placeholder="Start writing…" />
          <div className="sheet-foot">
            <span>{text.trim() ? text.trim().split(/\s+/).length + ' words' : todayStr()}</span>
            <button
              className="btn btn-primary btn-sm"
              disabled={!text.trim()}
              onClick={() => {
                onSaveEntry({
                  q,
                  text: text.trim(),
                  date: todayStr(),
                  daily_word_id: word?.id || null,
                  source,
                });
                setText('');
              }}
            >
              Save entry
            </button>
          </div>
        </div>
        {!word && (
          <section className="prompt-card" style={{ marginTop: 28 }}>
            <span className="lbl"><Icon name="book-open" />Also from Daily Word</span>
            <p>Tap Reflect in Journal on today’s reading to write from that reflection question with the date and Daily Word attached.</p>
            <button className="btn btn-line btn-sm" onClick={() => onNav('word')}>Open Daily Word</button>
          </section>
        )}
        {entries.length > 0 && (
          <section className="entries" aria-label="Your journal entries">
            <h2>Your entries</h2>
            {entries.map((e, i) => (
              <div className="entry" key={e.id || i}>
                <time>{e.date}{e.source === 'daily_word' ? ' · Daily Word' : ' · Weekly'}</time>
                <p>{e.text}</p>
                <q>{e.q}</q>
              </div>
            ))}
          </section>
        )}
      </div></div>
    </main>
  );
}

function LibraryPage({ saved, savedWordDetails, entries, onNav }) {
  const words = saved.map(key => savedWordDetails.find(w => w && savedWordKey(w) === key)
    || DAILY_WORDS.find(w => w.reference === key)).filter(Boolean);
  const linked = (word) => entries.filter(e => e.daily_word_id && word.id && e.daily_word_id === word.id);
  return (
    <main className="lib" data-screen-label="08 Library">
      <div className="wrap">
        <h1 className="display">Library</h1>
        <p className="hint">Saved Daily Words and journal entries connected to them. Write in Journal.</p>
        {words.length ? (
          <div className="lib-list">
            {words.map(w => (
              <article className="lib-item" key={savedWordKey(w)}>
                <span className="type">{w.type}</span>
                <blockquote>{w.body}</blockquote>
                <div className="row"><p className="word-ref"><b>{w.reference}</b>{w.translation}</p></div>
                {linked(w).map((e, i) => (
                  <div className="entry" key={e.id || i} style={{ marginTop: 12 }}>
                    <time>{e.date} · Journal</time>
                    <p>{e.text}</p>
                    <q>{e.q}</q>
                  </div>
                ))}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty lib-empty">
            <Icon name="bookmark" />
            <h3>Nothing saved yet.</h3>
            <p>Tap Save on a Daily Word and it lands here.</p>
            <button className="btn btn-line btn-sm" style={{ marginTop: 18 }} onClick={() => onNav('word')}>Today's reading</button>
            <button className="btn btn-line btn-sm" style={{ marginTop: 12 }} onClick={() => onNav('journal')}>
              <Icon name="pen-line" />Open Journal
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

Object.assign(window, { AppShell, TablePage, WordPage, JournalPage, LibraryPage, WordCard, PromptCard, AppCard });
