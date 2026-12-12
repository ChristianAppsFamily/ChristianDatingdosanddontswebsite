/* member.jsx — authenticated experience */
function AppShell({ user, route, onNav, children }) {
  const [menu, setMenu] = useState(false);
  const [keyboard, setKeyboard] = useState(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let fullHeight = window.innerHeight;
    let frame;
    const update = () => {
      const input = document.activeElement?.matches('.conversation-composer textarea') ? document.activeElement : null;
      if (!input) fullHeight = window.innerHeight;
      const open = input && innerWidth < 960 && Math.max(fullHeight, innerHeight) - viewport.height > 120;
      setKeyboard(open ? { height: Math.round(viewport.height), inset: Math.max(0, innerHeight - viewport.height) } : null);
      cancelAnimationFrame(frame);
      if (open) frame = requestAnimationFrame(() => {
        const edge = viewport.offsetTop + viewport.height;
        const bounds = input.getBoundingClientRect();
        if (bounds.bottom > edge - 12) window.scrollBy(0, bounds.bottom - edge + 12);
        else if (bounds.top < viewport.offsetTop + 64) window.scrollBy(0, bounds.top - viewport.offsetTop - 64);
      });
    };
    viewport.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, []);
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
    ['checklist', 'Do’s & Don’ts', 'list-checks'],
    ['library', 'Library', 'library'],
  ];
  const cur = route === 'dashboard' ? 'table' : route === 'journal' ? 'library' : route;
  return (
    <div className="app-body" data-keyboard={keyboard ? 'open' : undefined}
      style={keyboard ? { '--visible-app-height': keyboard.height + 'px', '--app-keyboard-inset': keyboard.inset + 'px' } : undefined}>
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

function PromptCard({ user, onJournal }) {
  const s = STAGES[user.stage];
  const prompt = useWeeklyQuestion(user, utcDateString());
  return (
    <section className="prompt-card" data-s={user.stage}>
      <span className="lbl"><Icon name={s.icon} />{WEEKLY_QUESTION_TITLE} · {s.label}</span>
      <h3>{prompt?.question || WEEKLY_PROMPTS[user.stage].question}</h3>
      <button className="btn btn-ink btn-sm" onClick={() => onJournal(prompt)}><Icon name="pen-line" />Answer in your journal</button>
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

function TablePage({ user, isPro, feed, filter, onFilter, saved, libraryStatus, onSave, onShare, h, onNav }) {
  const { word, loading, failed } = useDailyWord();
  const wordSaved = word && libraryStatus !== 'loading' && saved.includes(savedWordKey(word));
  const filterLabel = filter === 'word' ? 'Daily Word' : STAGES[filter]?.label;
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
            ? <WordCard word={word} saved={!!wordSaved} onSave={() => onSave(word)} onOpen={() => onNav('word')}
                onShare={onShare} onReflect={() => onNav('journal', { word })} />
            : <DailyWordStatus loading={loading} failed={failed} />}
          </div>
          <section className="tbl-feed" aria-labelledby="tbl-h">
            <div className="feed-head">
              <div>
                <h2 id="tbl-h">The Table</h2>
                <p>Lift each other up. Free members can read. Pro members can join the conversation.</p>
              </div>
            </div>
            <Filters value={filter} onChange={onFilter} />
            {isPro ? <Composer user={user} onSubmit={h.post} /> : <UpgradeCard onSubscribe={h.subscribe} trialUsed={!!user.subscription_status} />}
            <CommentsPanel key={filter} user={user} feed={feed} h={h} canReply={isPro}
              empty={filterLabel ? `Nothing in ${filterLabel} yet.` : 'Posts from members will appear here.'} />
          </section>
          <aside className="tbl-extras" aria-label="This week">
            <PromptCard user={user} onJournal={prompt => onNav('journal', { prompt })} />
            <AppCard />
            {isPro && <div className="quiet"><b>Before you open the Table</b><p>Name one person to pray for, then pause.</p></div>}
            <p className="faith">“Not by might, nor by power, but by my Spirit.”<span>(Zechariah 4:6)</span></p>
          </aside>
        </div>
      </div>
    </main>
  );
}

function useWeeklyQuestion(user, day) {
  const key = [user.id, user.stage, day].join(':');
  const [record, setRecord] = useState(null);

  useEffect(() => {
    let active = true, request = 0;
    const load = async () => {
      const current = ++request;
      const prompt = await dbFetchWeeklyPrompt(user.stage).catch(() => null);
      if (active && current === request) setRecord({
        key, prompt: prompt?.stage === user.stage ? prompt : { id: null, question: WEEKLY_PROMPTS[user.stage].question },
      });
    };
    load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [key]);

  return record?.key === key ? record.prompt : null;
}

function WeeklyQuestionLike({ promptId }) {
  const [like, setLike] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const generation = useRef(0);

  const refresh = async () => {
    if (pending.current) return;
    const request = ++generation.current;
    try {
      const data = await dbWeeklyPromptLike(promptId);
      if (request === generation.current) { setLike(data); setError(''); }
    } catch (cause) {
      if (request !== generation.current) return;
      setError(['PGRST202', '42883', '404'].includes(cause.code) ? 'unavailable' : 'retry');
    }
  };

  useEffect(() => {
    refresh();
    window.addEventListener('focus', refresh);
    return () => { generation.current++; window.removeEventListener('focus', refresh); };
  }, [promptId]);

  const toggle = async () => {
    if (!like || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const request = ++generation.current;
    const next = !like.liked;
    try {
      const data = await dbWeeklyPromptLike(promptId, next);
      if (request === generation.current) setLike(data);
    } catch {
      if (request === generation.current) setError('write');
    } finally {
      pending.current = false;
      if (request === generation.current) setBusy(false);
    }
  };

  return <div className="weekly-like">
    <ReactionButton kind="with_you" label={error === 'unavailable' ? 'Likes are unavailable' : 'Like this question'}
      pressed={!!like?.liked} count={like?.count} disabled={!like || busy} onClick={toggle} />
    {error === 'retry' && <button className="conversation-text weekly-like-retry" type="button" onClick={refresh}>Retry likes</button>}
    {error === 'write' && <span className="weekly-like-retry" role="alert">Could not save your like. Try again.</span>}
  </div>;
}

function QuestionOfTheWeek({ user, day, onJournal }) {
  const prompt = useWeeklyQuestion(user, day);
  return <section className="weekly-question" aria-labelledby="weekly-question-title">
    <h2 className="devotional-heading" id="weekly-question-title">Question of The Week</h2>
    <p className="weekly-stage">{STAGES[user.stage]?.label}</p>
    <div className="weekly-card">
      {prompt ? <>
        <p>{prompt.question}</p>
        <div className="weekly-actions">
          <button type="button" className="btn btn-ink" onClick={() => onJournal(prompt)}><Icon name="notebook-pen" />Write in journal</button>
          {prompt.id
            ? <WeeklyQuestionLike key={prompt.id} promptId={prompt.id} />
            : <ReactionButton kind="with_you" label="Likes are unavailable" pressed={false} disabled />}
        </div>
      </> : <p className="hint" role="status">Loading question…</p>}
    </div>
  </section>;
}

function ScriptureCard({ word }) {
  return <section className="reader-plate" aria-label="Scripture">
    <blockquote>{word.body}</blockquote>
    <p>{[word.reference, word.translation].filter(Boolean).join(' · ')}</p>
  </section>;
}

function DailyWordActionBar({ saved, ready, onSave, onShare, onJournal }) {
  return <div className="reader-acts" role="group" aria-label="Reading actions">
    <button type="button" aria-pressed={saved} disabled={!ready} onClick={onSave}>
      <svg className="reading-bookmark" aria-hidden="true" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 4h12v17l-6-4-6 4z" />
      </svg>{saved ? 'Saved' : 'Save'}
    </button>
    <button type="button" onClick={onShare}><Icon name="share" />Share</button>
    <button type="button" onClick={onJournal}><Icon name="notebook-pen" />Journal</button>
  </div>;
}

function WordPage({ user, feed, wordState, saved, libraryStatus, onSave, onShare, onNav, h }) {
  const { word, loading, failed } = wordState;
  const savedReading = !!word && saved.includes(savedWordKey(word));
  const day = utcDateString();
  return (
    <main className="reader" data-screen-label="06 Daily Word" aria-label="Daily Word">
      <div className="wrap reader-layout">
        <div className="reader-col">
          <h1 className="devotional-heading">{formatWordDate(word?.date || day)}</h1>
          {word ? <>
            <ScriptureCard word={word} />
            <DailyWordActionBar saved={savedReading} ready={libraryStatus === 'ready' || libraryStatus === 'error'}
              onSave={() => onSave(word)} onShare={onShare} onJournal={() => onNav('journal', { word })} />
          </> : (
            <p className="reader-plate" role="status">
              {loading ? 'Loading today’s reading…' : failed ? 'Could not load the Daily Word. Try again.' : 'There is no published Daily Word yet.'}
              {failed && <button className="conversation-text" type="button" onClick={() => loadSharedDailyWord(true)}>Retry</button>}
            </p>
          )}
          <QuestionOfTheWeek user={user} day={day} onJournal={prompt => onNav('journal', { prompt })} />
        </div>
        {word && <CommentsPanel key={word.id} user={user} daily feed={feed} h={h} canReply />}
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
  const currentPrompt = useWeeklyQuestion(user, utcDateString());
  const prompt = journalContext?.prompt || (word ? null : currentPrompt);
  const q = editing?.q || word?.reflection || prompt?.question || WEEKLY_PROMPTS[user.stage].question;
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
      prompt_id: editing ? editing.prompt_id : prompt?.id || null,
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
