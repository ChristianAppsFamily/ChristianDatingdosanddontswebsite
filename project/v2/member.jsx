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
  const cur = route === 'dashboard' ? 'table' : ['journal', 'journalHistory'].includes(route) ? 'library' : route;
  return (
    <div className={'app-body' + (route === 'word' ? ' reading-app' : '')} data-keyboard={keyboard ? 'open' : undefined}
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

function TablePage({ user, isPro, feed, filter, onFilter, h, onNav }) {
  return <main className="tbl" data-screen-label={isPro ? '04 The Table (Pro)' : '04 The Table (free member)'}>
    <div className="tbl-feed">
      <header className="table-heading">
        <h1 className="devotional-heading">The Table</h1>
        <p>Different seasons. Shared wisdom. Growing together in Christ.</p>
      </header>
      <CommunityFeed user={user} isPro={isPro} feed={feed} filter={filter} onFilter={onFilter} h={h} onNav={onNav} />
    </div>
  </main>;
}

function useWeeklyQuestion(user, day) {
  const key = [user.id, user.stage, day].join(':');
  const [record, setRecord] = useState(null);

  useEffect(() => {
    let active = true, request = 0;
    const load = async () => {
      const current = ++request;
      const prompt = await dbFetchWeeklyPrompt(user.stage, day).catch(() => null);
      if (active && current === request) setRecord({
        key, prompt,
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

function QuestionOfTheWeek({ prompt }) {
  return <section className="weekly-question" aria-labelledby="weekly-question-title">
    <h2 id="weekly-question-title">Question of The Week</h2>
    <p className="weekly-stage">{STAGES[prompt.stage].label}</p>
    <div className="weekly-card">
      <p>{prompt.question}</p>
      <div className="weekly-actions"><WeeklyQuestionLike key={prompt.id} promptId={prompt.id} /></div>
    </div>
  </section>;
}

function ScriptureCard({ word }) {
  return <section className="reader-plate" aria-label="Scripture">
    <blockquote>{word.body}</blockquote>
    <p>{[word.reference, word.translation].filter(Boolean).join(' · ')}</p>
  </section>;
}

function DailyWordActionBar({ saved, ready, onSave, onShare, onJournal, preview = false }) {
  return <div className="reader-acts" role="group" aria-label="Reading actions">
    <button type="button" aria-pressed={saved} disabled={!ready} onClick={onSave}>
      <svg className="reading-bookmark" aria-hidden="true" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 4h12v17l-6-4-6 4z" />
      </svg>{saved ? 'Saved' : 'Save'}
    </button>
    <button type="button" disabled={preview} onClick={onShare}><Icon name="share" />Share</button>
    <button type="button" disabled={preview} onClick={onJournal}><Icon name="notebook-pen" />Journal</button>
  </div>;
}

function DailyWordReading({ word, actions, mode = '' }) {
  const paragraphs = word.devotional_body?.trim().split(/\r?\n[ \t]*\r?\n+/) || [];
  const DateHeading = mode ? 'h4' : 'h1';
  return <article className={'daily-reading ' + mode}>
    <DateHeading className="devotional-heading">{formatWordDate(word.date)}</DateHeading>
    <span className="reader-date-accent" aria-hidden="true" />
    <section className="reader-scripture" aria-label="Scripture">
      <blockquote>{word.body}</blockquote>
      <p>{[word.reference, word.translation].filter(Boolean).join(' · ')}</p>
    </section>
    {word.devotional_title?.trim() && paragraphs.length > 0 && (
      <section className="reader-devotional" aria-labelledby={mode ? 'preview-devotional' : 'daily-devotional'}>
        <p className="reader-devotional-label">TODAY'S DEVOTIONAL</p>
        <h2 id={mode ? 'preview-devotional' : 'daily-devotional'}>{word.devotional_title}</h2>
        {paragraphs.map((paragraph, index) => <p className="reader-paragraph" key={index}>{paragraph}</p>)}
      </section>
    )}
    {actions && <div className="reader-action-divider">{actions}</div>}
  </article>;
}

function ReadingStatus({ loading, failed, retry }) {
  return loading ? <div className="reader-skeleton" role="status" aria-label="Loading Daily Word">
    <i /><i /><i /><i /><i />
  </div> : <div className="reader-status" role="status">
    <p>{failed ? 'Could not load the Daily Word.' : 'There is no published Daily Word available.'}</p>
    {failed && <button className="conversation-text" type="button" onClick={retry}>Try again</button>}
  </div>;
}

function WordPage({ user, feed, wordState, saved, libraryStatus, onSave, onShare, onNav, h, devotionalPreview = false }) {
  const { word, loading, failed } = wordState;
  const savedReading = !!word && saved.includes(savedWordKey(word));
  const preview = devotionalPreview && word?.id === DEVOTIONAL_PREVIEW.id;
  return (
    <main className="reader" data-screen-label="06 Daily Word" aria-label="Daily Word">
      <div className="wrap reader-layout">
        <div className="reader-col">
          {preview && <p className="reader-devotional-label">Test devotional</p>}
          {word ? <DailyWordReading word={preview ? { ...word, ...DEVOTIONAL_PREVIEW } : word} actions={
            <DailyWordActionBar saved={savedReading} ready={libraryStatus === 'ready' || libraryStatus === 'error'}
              onSave={() => onSave(word)} onShare={onShare} onJournal={() => onNav('journal', { word })} />
          } /> : <ReadingStatus loading={loading} failed={failed} retry={wordState.retry || (() => loadSharedDailyWord(true))} />}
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

function JournalEditor({ initial = '', busy = false, onSave, onCancel }) {
  const [text, setText] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  const submit = async event => {
    event.preventDefault();
    if (busy || pending.current || !count) return;
    pending.current = true;
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const result = await onSave(text.trim());
      if (!result?.ok) throw new Error(result?.error?.message || 'Could not save. Your writing is still here.');
      setText('');
      setSaved(true);
    } catch (cause) { setError(cause.message); }
    finally { pending.current = false; setSaving(false); }
  };
  return <form className="sheet" onSubmit={submit}>
    <label htmlFor="j-text" className="sr-only">Journal entry</label>
    <textarea id="j-text" value={text} maxLength={20000} placeholder="Start writing..." readOnly={saving}
      onChange={event => { setText(event.target.value); setSaved(false); }} />
    <div className="sheet-foot">
      <span>{count} {count === 1 ? 'word' : 'words'}</span>
      <div className="sheet-actions">
        <span role="status">{saved ? 'Saved' : ''}</span>
        {onCancel && <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary btn-sm" disabled={!count || saving || busy}>{saving ? 'Saving…' : onCancel ? 'Save changes' : 'Save entry'}</button>
      </div>
    </div>
    {error && <p className="journal-error" role="alert">{error}</p>}
  </form>;
}

function JournalPage({ user, journalStatus, journalContext, wordState, onSaveEntry }) {
  const day = usePublishingDay();
  const prompt = useWeeklyQuestion(user, day);
  const linked = !!journalContext?.word?.id;
  const word = linked && journalContext.word.body ? journalContext.word : wordState.word;
  return <div className="journal-col">
    <h2 className="devotional-heading">{formatWordDate(word?.date || day)}</h2>
    {word ? <ScriptureCard word={word} /> : <p className="reader-plate" role="status">
      {wordState.loading ? 'Loading today’s Scripture…' : wordState.failed ? 'Could not load Scripture.' : 'There is no published Scripture yet.'}
      {wordState.failed && <button className="conversation-text" type="button" onClick={() => loadSharedDailyWord(true)}>Retry</button>}
    </p>}
    {prompt && <QuestionOfTheWeek prompt={prompt} />}
    <JournalEditor busy={journalStatus === 'loading' || journalStatus === 'idle' || !word && wordState.loading} onSave={text => onSaveEntry({
      q: linked ? word?.reflection || journalContext.word.reference || 'Reflection' : prompt?.question || word?.reference || 'Reflection',
      text, date: day, daily_word_id: linked ? journalContext.word.id : word?.id,
      prompt_id: linked ? null : prompt?.id,
      source: linked || word?.id ? 'daily_word' : 'weekly',
    })} />
  </div>;
}

function JournalHistory({ entries, drafts, journalStatus, onSaveEntry, onDeleteEntry, onDismissDraft, onNav }) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const loading = journalStatus === 'loading' || journalStatus === 'idle';
  const remove = async entry => {
    if (saving || !window.confirm('Delete this journal entry?')) return;
    setSaving(true);
    setError('');
    try {
      const result = await onDeleteEntry(entry);
      if (!result?.ok) setError(result?.error?.message || 'Could not delete the entry.');
    } catch { setError('Could not delete the entry.'); }
    finally { setSaving(false); }
  };
  const saveDraft = async draft => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await onSaveEntry({ ...draft, confirmed: false });
      if (!result?.ok) setError(result?.error?.message || 'Could not save that draft.');
    } catch { setError('Could not save that draft.'); }
    finally { setSaving(false); }
  };

  return (
    <main className="lib journal-col journal-history">
      <button type="button" className="conversation-text" onClick={() => onNav('library')}><Icon name="chevron-left" />Library</button>
      <h1 className="devotional-heading">Journal history</h1>
      {error && <p className="journal-error" role="alert">{error}</p>}
      {editing ? <>
        <p>{editing.q}</p>
        <JournalEditor key={editing.id} initial={editing.text} onCancel={() => setEditing(null)} onSave={async text => {
          const result = await onSaveEntry({ ...editing, text });
          if (result?.ok) setEditing(null);
          return result;
        }} />
      </> : <>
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
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => setEditing(draft)}>Edit</button>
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
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => setEditing(e)}>Edit</button>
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
          <p className="hint">No entries yet.</p>
        )}
      </>}
    </main>
  );
}

function LibraryPage({ tab, words, deviceSaves, libraryStatus, onNav, onSave, onShare, children }) {
  const [search, setSearch] = useState('');
  const contains = word => [word.body, word.reference, word.translation].some(value => value?.toLowerCase().includes(search.trim().toLowerCase()));
  const cards = readings => readings.filter(contains).map(word => <SavedWordCard key={savedWordKey(word)} word={word}
    onRemove={() => onSave(word)} onShare={() => onShare(word)} onJournal={() => onNav('journal', { word })} />);
  const showingJournal = tab === 'journal';
  const loading = libraryStatus === 'loading' || libraryStatus === 'idle';
  const hasSaves = words.length > 0 || deviceSaves.length > 0;
  const tabs = [{ id: 'library', label: 'Saved Words', icon: 'bookmark' }, { id: 'journal', label: 'Journal', icon: 'notebook-pen' }];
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
        <h1 className="devotional-heading">My Library</h1>
        <div className="lib-tabs" role="tablist" aria-label="Library">
          {tabs.map(({ id, label, icon }) => (
            <button key={id} type="button" className="chip" role="tab"
              id={'library-tab-' + id} aria-controls={'library-panel-' + id}
              aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
              onClick={() => { if (tab !== id) onNav(id); }} onKeyDown={onTabKey}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </div>
        <section role="tabpanel" id="library-panel-library" aria-labelledby="library-tab-library" tabIndex={0} hidden={showingJournal}>
          {!showingJournal && <>
            {loading && <p className="hint" role="status">Loading your saved words…</p>}
            {libraryStatus === 'error' && <p className="hint" role="status">Could not sync your saved words. Try refreshing.</p>}
            <div className="library-tools">
              {hasSaves && <input className="input" type="search" aria-label="Search saved words" placeholder="Search saved words..." value={search} onChange={e => setSearch(e.target.value)} />}
              <button type="button" className="conversation-text" onClick={() => onNav('journalHistory')}><Icon name="history" />Journal history</button>
            </div>
            {words.some(contains) && <div className="lib-list">{cards(words)}</div>}
            {hasSaves && !words.some(contains) && !deviceSaves.some(contains) && <p role="status">No saved words match your search.</p>}
            {deviceSaves.some(contains) && (
              <section className="lib-device" aria-labelledby="library-device-heading">
                <h2 id="library-device-heading">On this device</h2>
                <div className="lib-list">
                  {cards(deviceSaves)}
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

function SavedWordCard({ word, onRemove, onShare, onJournal }) {
  return <article className="lib-item">
    {word.date && <time dateTime={word.date}>{formatWordDate(word.date)}</time>}
    <ScriptureCard word={word} />
    <DailyWordActionBar saved ready onSave={onRemove} onShare={onShare} onJournal={onJournal} />
  </article>;
}

Object.assign(window, { AppShell, TablePage, WordPage, JournalPage, JournalHistory, LibraryPage });
