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
    ['library', 'Library', 'library'],
  ];
  const cur = route === 'dashboard' ? 'table' : route === 'journal' ? 'library' : route;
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
      <nav className="tabbar tabbar-four" aria-label="Primary">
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
      <span className="lbl"><Icon name={s.icon} />{WEEKLY_QUESTION_TITLE} · {s.label}</span>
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

function filterTablePosts(posts, filter) {
  if (filter === 'all') return posts;
  if (filter === 'word') return posts.filter(isDailyWordPost);
  // Stage chips: only posts authored by members in that stage.
  return posts.filter((p) => p.stage === filter);
}

function TablePage({ user, isPro, posts, postsStatus = 'idle', saved, libraryStatus = 'ready', onSave, onShare, h, onNav }) {
  const [filter, setFilter] = useState('all');
  const { word, loading, failed } = useDailyWord();
  const list = filterTablePosts(posts, filter);
  const feedLoading = postsStatus === 'loading' || postsStatus === 'idle';
  const wordSaved = word && libraryStatus !== 'loading' && saved.includes(savedWordKey(word));
  const filterLabel = filter === 'all'
    ? null
    : filter === 'word'
      ? 'Daily Word'
      : (STAGES[filter] || {}).label;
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
                saved={!!wordSaved}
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
              <div className="feed" data-filter={filter}>
                {feedLoading && posts.length === 0 && (
                  <p className="hint" role="status">Loading The Table…</p>
                )}
                {list.map(p => (
                  <div key={p.id}>
                    <PostItem
                      post={p}
                      currentUserId={user.id}
                      locked={!isPro}
                      replyLocked={!isPro}
                      onRequirePro={() => (h.openSeat ? h.openSeat() : h.subscribe && h.subscribe('annual'))}
                      onReact={h.react}
                      onReply={h.reply}
                      onReplyReact={h.replyReact}
                      onEditPost={h.editPost}
                      onDeletePost={h.deletePost}
                      onEditReply={h.editReply}
                      onDeleteReply={h.deleteReply}
                    />
                  </div>
                ))}
                {!feedLoading && list.length === 0 && (
                  postsStatus === 'error'
                    ? <div className="empty"><Icon name="message-circle" /><h3>Could not load The Table.</h3><p>Try refreshing the page.</p></div>
                    : posts.length === 0
                      ? <div className="empty"><Icon name="message-circle" /><h3>The Table is just getting started.</h3><p>{isPro ? 'Be the first to share a prayer or a praise.' : 'Posts from members will appear here.'}</p></div>
                      : (
                        <div className="empty">
                          <Icon name="message-circle" />
                          <h3>{filterLabel ? `Nothing in ${filterLabel} yet.` : 'Nothing in this filter yet.'}</h3>
                          <p>{filter === 'word'
                            ? 'Comments from Daily Word will show up here.'
                            : 'Try another filter, or check back soon.'}</p>
                        </div>
                      )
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

function WordPage({
  user,
  isPro,
  posts,
  postsStatus = 'idle',
  saved,
  libraryStatus = 'ready',
  onSave,
  onShare,
  onNav,
  onSubscribe,
  onComment,
  onReact,
  onReply,
  onReplyReact,
  onEditPost,
  onDeletePost,
  onEditReply,
  onDeleteReply,
}) {
  const { word, loading, failed } = useDailyWord();
  const [comment, setComment] = useState('');
  const isSaved = word && libraryStatus !== 'loading' && saved.includes(savedWordKey(word));
  const thread = word ? posts.filter(p => p.daily_word_id === word.id) : [];
  const commentsLoading = postsStatus === 'loading' || postsStatus === 'idle';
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
              <button className="ghost" aria-pressed={!!isSaved} onClick={() => onSave(word)}><Icon name="bookmark" />{isSaved ? 'Saved' : 'Save'}</button>
              <button className="ghost" onClick={onShare}><Icon name="share" />Share</button>
              <button className="ghost" onClick={() => onNav('journal', { word })}><Icon name="pen-line" />Reflect in Journal</button>
            </div>
            <section className="word-comments" aria-label="Discussion">
              <h2>Discussion</h2>
              <p className="hint">Comments also appear in The Table under Daily Word. Free members can engage here; The Table stays read-only until Pro.</p>
              <div className="word-comment-list feed">
                {commentsLoading && thread.length === 0 && <p className="hint" role="status">Loading comments…</p>}
                {!commentsLoading && thread.length === 0 && <p className="hint">Be the first to leave a word of encouragement.</p>}
                {thread.map(p => (
                  <PostItem
                    key={p.id}
                    post={p}
                    currentUserId={user.id}
                    locked={false}
                    replyLocked={false}
                    onReact={onReact}
                    onReply={onReply}
                    onReplyReact={onReplyReact}
                    onEditPost={onEditPost}
                    onDeletePost={onDeletePost}
                    onEditReply={onEditReply}
                    onDeleteReply={onDeleteReply}
                  />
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

function formatEntryDate(value) {
  if (isIsoDate(value)) return formatWordDate(value);
  return value || todayStr();
}

function JournalPage({
  user,
  entries,
  drafts = [],
  journalStatus = 'ready',
  journalContext,
  onSaveEntry,
  onDeleteEntry,
  onDismissDraft,
  onNav,
}) {
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const editingId = editing?.id;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const s = STAGES[user.stage];
  const word = journalContext?.word || null;
  const q = editing?.q || word?.reflection || WEEKLY_PROMPTS[user.stage].question;
  const source = word ? 'daily_word' : 'weekly';
  const loading = journalStatus === 'loading' || journalStatus === 'idle';

  const beginEdit = (entry) => {
    setEditing(entry);
    setText(entry.text || '');
    setError('');
  };

  const cancelEdit = () => {
    setEditing(null);
    setText('');
    setError('');
  };

  const save = async () => {
    const body = text.trim();
    if (!body || saving) return;
    setSaving(true);
    setError('');
    const payload = {
      id: editingId,
      confirmed: !!editing?.confirmed,
      q,
      text: body,
      date: editing ? editing.date : utcDateString(),
      daily_word_id: editing ? editing.daily_word_id : word?.id || null,
      prompt_id: editing?.prompt_id || null,
      source: editing ? editing.source : source,
    };
    const res = await onSaveEntry(payload);
    setSaving(false);
    if (!res?.ok) {
      setError(res?.error?.message || 'Could not save that entry. Your writing is still here.');
      return;
    }
    setText('');
    setEditing(null);
  };

  const remove = async (entry) => {
    if (saving) return;
    setSaving(true);
    setError('');
    const res = await onDeleteEntry(entry);
    setSaving(false);
    if (!res?.ok) {
      setError(res?.error?.message || 'Could not delete that entry.');
      return;
    }
    if (editingId === entry.id) cancelEdit();
  };

  const saveDraft = async (draft) => {
    if (saving) return;
    setSaving(true);
    setError('');
    const res = await onSaveEntry({
      ...draft,
      confirmed: false,
      q: draft.q || q,
    });
    setSaving(false);
    if (!res?.ok) setError(res?.error?.message || 'Could not save that draft.');
  };

  return (
    <div className="journal-col rise">
        <div className="prompt-card" data-s={user.stage} style={{ background: 'none', padding: 0 }}>
          <span className="lbl">
            <Icon name={word ? 'book-open' : s.icon} />
            {editing ? 'Edit journal entry' : word ? `Daily Word reflection · ${word.reference || 'Today'}` : `${WEEKLY_QUESTION_TITLE} · ${s.label}`}
          </span>
        </div>
        {word && !editing && <p className="hint">{todayStr()} · Linked to this Daily Word. Unsaving the word later will not delete this entry.</p>}
        <h2 className="display journal-prompt">{q}</h2>
        <div className="sheet">
          <label htmlFor="j-text" className="sr-only">Your journal entry</label>
          <textarea
            id="j-text"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Start writing…"
            disabled={saving || loading}
          />
          <div className="sheet-foot">
            <span>{text.trim() ? text.trim().split(/\s+/).length + ' words' : todayStr()}</span>
            <div className="sheet-actions">
              {editingId && (
                <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={cancelEdit}>Cancel</button>
              )}
              <button
                className="btn btn-primary btn-sm"
                disabled={!text.trim() || saving || loading}
                onClick={save}
              >
                {saving ? 'Saving…' : editingId ? 'Update entry' : 'Save entry'}
              </button>
            </div>
          </div>
          {error && <p className="hint journal-error" role="alert">{error}</p>}
        </div>
        {!word && (
          <section className="prompt-card" style={{ marginTop: 28 }}>
            <span className="lbl"><Icon name="book-open" />Also from Daily Word</span>
            <p>Tap Reflect in Journal on today’s reading to write from that reflection question with the date and Daily Word attached.</p>
            <button className="btn btn-line btn-sm" onClick={() => onNav('word')}>Open Daily Word</button>
          </section>
        )}
        {loading && (
          <p className="hint" role="status" style={{ marginTop: 28 }}>Loading your journal…</p>
        )}
        {!loading && drafts.length > 0 && (
          <section className="entries" aria-label="Recoverable journal drafts">
            <h2>On this device</h2>
            <p className="hint">These drafts were kept locally and still need to be saved to your account.</p>
            {drafts.map((draft) => (
              <div className="entry" key={draft.id}>
                <time>{formatEntryDate(draft.date)} · Draft</time>
                <p>{draft.text}</p>
                <q>{draft.q}</q>
                <div className="entry-actions">
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => saveDraft(draft)}>Save to account</button>
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => beginEdit(draft)}>Edit</button>
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => onDismissDraft?.(draft.id)}>Dismiss</button>
                </div>
              </div>
            ))}
          </section>
        )}
        {!loading && entries.length > 0 && (
          <section className="entries" aria-label="Your journal entries">
            <h2>Your entries</h2>
            {entries.map((e) => (
              <div className="entry" key={e.id}>
                <time>{formatEntryDate(e.date)}{e.source === 'daily_word' ? ' · Daily Word' : ' · Weekly'}</time>
                <p>{e.text}</p>
                <q>{e.q}</q>
                <div className="entry-actions">
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => beginEdit(e)}>Edit</button>
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => remove(e)}>Delete</button>
                </div>
              </div>
            ))}
          </section>
        )}
        {!loading && journalStatus === 'error' && entries.length === 0 && drafts.length === 0 && (
          <p className="hint" role="status">Could not load your journal right now. Try refreshing.</p>
        )}
        {!loading && journalStatus === 'ready' && entries.length === 0 && drafts.length === 0 && (
          <p className="hint">No entries yet. Write above and tap Save entry.</p>
        )}
    </div>
  );
}

function LibraryPage({ tab, words, deviceSaves, libraryStatus, onNav, children }) {
  const showingJournal = tab === 'journal';
  const loading = libraryStatus === 'loading' || libraryStatus === 'idle';
  const hasSaves = words.length > 0 || deviceSaves.length > 0;
  const tabs = [{ id: 'library', label: 'Saved Words' }, { id: 'journal', label: 'Journal' }];
  const onTabKey = event => {
    const target = {
      ArrowLeft: showingJournal ? 'library' : 'journal',
      ArrowRight: showingJournal ? 'library' : 'journal',
      Home: 'library',
      End: 'journal',
    }[event.key];
    if (!target) return;
    event.preventDefault();
    if (target !== tab) onNav(target);
    document.getElementById('library-tab-' + target)?.focus();
  };

  return (
    <main className="lib" data-screen-label="08 Library">
      <div className="wrap">
        <h1 className="display">Library</h1>
        <div className="lib-tabs" role="tablist" aria-label="Library">
          {tabs.map(({ id, label }) => (
            <button key={id} type="button" className="chip" role="tab"
              id={'library-tab-' + id} aria-controls={'library-panel-' + id}
              aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
              onClick={() => { if (tab !== id) onNav(id); }} onKeyDown={onTabKey}>
              {label}
            </button>
          ))}
        </div>
        <section role="tabpanel" id="library-panel-library" aria-labelledby="library-tab-library" tabIndex={0} hidden={showingJournal}>
          {!showingJournal && <>
            {loading && <p className="hint" role="status">Loading your saved words…</p>}
            {libraryStatus === 'error' && <p className="hint" role="status">Could not sync your saved words. Try refreshing.</p>}
            {words.length > 0 && <div className="lib-list">{words.map(word => <SavedWordCard key={word.id} word={word} />)}</div>}
            {deviceSaves.length > 0 && (
              <section className="lib-device" aria-labelledby="library-device-heading">
                <h2 id="library-device-heading">On this device</h2>
                <div className="lib-list">
                  {deviceSaves.map(word => <SavedWordCard key={savedWordKey(word)} word={word} />)}
                </div>
              </section>
            )}
            {!loading && libraryStatus === 'ready' && !hasSaves && (
              <div className="empty lib-empty">
                <Icon name="bookmark" />
                <h3>Nothing saved yet.</h3>
                <p>Tap Save on a Daily Word and it lands here.</p>
                <button className="btn btn-line btn-sm" onClick={() => onNav('word')}>Today's reading</button>
              </div>
            )}
          </>}
        </section>
        <section role="tabpanel" id="library-panel-journal" aria-labelledby="library-tab-journal" tabIndex={0} hidden={!showingJournal}>
          {children}
        </section>
      </div>
    </main>
  );
}

function SavedWordCard({ word }) {
  return (
    <article className="lib-item">
      {word.type && <span className="type">{word.type}</span>}
      {word.body && <blockquote>{word.body}</blockquote>}
      <p className="word-ref"><b>{word.reference || 'Saved reading'}</b>{word.translation && ` · ${word.translation}`}</p>
    </article>
  );
}

Object.assign(window, { AppShell, TablePage, WordPage, JournalPage, LibraryPage, WordCard, PromptCard, AppCard });
