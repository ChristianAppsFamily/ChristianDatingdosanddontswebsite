const STUDIO_GUIDANCE_LABELS = ['Do headline', 'Do guidance', 'Do Scripture reference', 'Don’t headline', 'Don’t guidance', 'Don’t Scripture reference'];
const STUDIO_READING_FIELDS = ['body','reference','translation','devotional_title','devotional_body'];

const studioReady = word => STUDIO_READING_FIELDS.every(key => word?.[key]?.trim()) &&
  studioDateValid(word.date) && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(word.publication_time ?? '') && !!word.publishing_zone?.trim();
const studioWeek = value => {
  const date = new Date(value + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return utcDateString(date);
};

function useStudioRPC(userId) {
  return React.useCallback(async (name, params = {}) => {
    const { data: { session } } = await sb.auth.getSession();
    if (session?.user.id !== userId) throw new Error('Sign in again to use Admin Studio.');
    const { data, error } = await sb.rpc(name, params).setHeader('Authorization', 'Bearer ' + session.access_token);
    if (error) throw error;
    return data;
  }, [userId]);
}

function StudioReadingEditor({ day, word, busy, onSave }) {
  const [draft, setDraft] = useState(() => ({
    date: day, body: '', reference: '', translation: '', devotional_title: '', devotional_body: '',
    publication_time: '00:00', publishing_zone: 'UTC', notes: '', ...word,
  }));
  const [preview, setPreview] = useState('mobile');
  const update = key => event => setDraft(current => ({ ...current, [key]: event.target.value }));
  const count = draft.devotional_body?.trim().split(/\s+/).filter(Boolean).length || 0;
  const live = word?.status === 'published';
  const ready = studioReady(draft);
  const titleMissing = !draft.devotional_title?.trim() || !draft.devotional_body?.trim();
  const previewWord = { ...draft, date: studioDateValid(draft.date) ? draft.date : day };
  return <div className={'studio-reading-editor ' + (preview === 'desktop' ? 'desktop-preview-mode' : '')}>
    <form onSubmit={event => { event.preventDefault(); onSave(draft, false); }}>
      <fieldset disabled={busy}>
        <legend>Scripture</legend>
        <label>Publication date<input type="date" value={draft.date} onChange={update('date')} readOnly={live} required /></label>
        <label>Scripture text<textarea value={draft.body || ''} onChange={update('body')} maxLength={24000} rows={3} /></label>
        <div className="studio-fields">
          <label>Scripture reference<input value={draft.reference || ''} onChange={update('reference')} maxLength={240} /></label>
          <label>Bible translation<select aria-label="Bible translation" value={draft.translation || ''} onChange={update('translation')}>
            <option value="">Select a translation</option>
            {!!word?.translation && !STUDIO_TRANSLATIONS.includes(word.translation) && <option value={word.translation}>{word.translation}</option>}
            {STUDIO_TRANSLATIONS.map(value => <option key={value}>{value}</option>)}
          </select></label>
        </div>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Devotional</legend>
        <label>Devotional title<input value={draft.devotional_title || ''} onChange={update('devotional_title')} maxLength={240} /></label>
        <label>Devotional body<textarea value={draft.devotional_body || ''} onChange={update('devotional_body')} maxLength={40000} rows={9} /></label>
        <p className="studio-meta" aria-live="polite">{count} {count === 1 ? 'word' : 'words'} · 150–250 suggested</p>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Publishing</legend>
        <div className="studio-fields">
          <label>Publication time<input type="time" required value={draft.publication_time} onChange={update('publication_time')} readOnly={live} /></label>
          <label>Publishing time zone<input required list="studio-time-zones" value={draft.publishing_zone} onChange={update('publishing_zone')} readOnly={live} /></label>
        </div>
        <datalist id="studio-time-zones">{['UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','Europe/London','Asia/Taipei','Australia/Sydney'].map(zone => <option key={zone} value={zone} />)}</datalist>
        <p className="studio-meta">Status · {live ? 'Published' : word?.status === 'scheduled' ? 'Scheduled' : 'Draft'}</p>
        {!live && !ready && <p className="studio-meta">{titleMissing ? 'Daily Word — Devotional needed' : 'Complete the Scripture fields and publication schedule.'}</p>}
        <label>Internal editorial notes<textarea rows={3} value={draft.notes || ''} onChange={update('notes')} maxLength={10000} /></label>
      </fieldset>
      <div className="studio-actions">
        <button className="btn btn-line" disabled={busy || !live && word?.status === 'scheduled'}>{live ? 'Save changes' : 'Save draft'}</button>
        {!live && <button type="button" className="btn btn-primary" disabled={busy || !ready} onClick={() => onSave(draft,true)}>
          {word?.status === 'scheduled' ? 'Update schedule' : 'Schedule'}
        </button>}
      </div>
    </form>
    <section className="studio-preview">
      <div className="studio-toolbar"><h3>Preview</h3>
        <div className="studio-toggle" role="group" aria-label="Preview size">
          {['mobile','desktop'].map(value => <button key={value} type="button" className="chip" aria-pressed={preview === value}
            onClick={() => setPreview(value)}>{value === 'mobile' ? 'Mobile' : 'Desktop'}</button>)}
        </div>
      </div>
      <div className={'preview-viewport ' + preview}>
        {draft.body.trim() ? <DailyWordReading word={previewWord} mode={'preview-' + preview}
          actions={<DailyWordActionBar ready={false} preview />} /> : <p className="studio-meta">Add Scripture to see the preview.</p>}
      </div>
    </section>
  </div>;
}

function StudioGuidanceEditor({ day, rows, busy, onSave }) {
  const [stage, setStage] = useState('');
  const existing = rows.find(row => (row.stage || '') === stage);
  return <>
    <label className="studio-select">Relationship stage<select aria-label="Relationship stage" value={stage} onChange={event => setStage(event.target.value)}>
      <option value="">All stages</option>{Object.entries(STAGES).map(([key,value]) => <option key={key} value={key}>{value.label}</option>)}
    </select></label>
    <StudioGuidanceFields key={stage} initial={existing} day={day} stage={stage} busy={busy} onSave={onSave} />
  </>;
}

function StudioGuidanceFields({ initial, day, stage, busy, onSave }) {
  const [entry, setEntry] = useState(initial || {});
  const ready = STUDIO_GUIDANCE_FIELDS.every(key => entry[key]?.trim());
  const datePassed = day <= utcDateString();
  return <form onSubmit={event => { event.preventDefault(); onSave({ ...entry, stage, publish_on: day }, false); }}>
    <fieldset disabled={busy}>
      <legend>Do and Don’t pair</legend>
      <p className="studio-meta">Both cards publish together at midnight UTC on {formatWordDate(day)}.</p>
      <div className="studio-fields">
        {[0,3].map(offset => <div key={offset}>
          {STUDIO_GUIDANCE_FIELDS.slice(offset,offset+3).map((key,i) => <label key={key}>{STUDIO_GUIDANCE_LABELS[offset+i]}
            <textarea rows={i === 1 ? 3 : 1} maxLength={[120,400,100][i]} value={entry[key] || ''}
              onChange={event => setEntry(current => ({ ...current, [key]: event.target.value }))} />
          </label>)}
        </div>)}
      </div>
    </fieldset>
    <div className="studio-actions">
      {(!initial || initial.is_draft) && <button type="button" className="btn btn-line" disabled={!ready || busy}
        onClick={() => onSave({ ...entry, stage, publish_on: day },true)}>Save pair as draft</button>}
      <button className="btn btn-primary" disabled={!ready || busy}>{initial && !initial.is_draft ? 'Save changes' : datePassed ? 'Publish pair' : 'Schedule pair'}</button>
    </div>
  </form>;
}

function StudioQuestionEditor({ day, rows, busy, onSave }) {
  const [stage, setStage] = useState('seeking');
  const [drafts, setDrafts] = useState({});
  const date = studioWeek(day);
  const existing = rows.find(row => row.week_start === date && row.stage === stage);
  const question = drafts[stage] ?? existing?.question ?? '';
  return <form onSubmit={event => { event.preventDefault(); if (question.trim()) onSave({ p_week: date, p_stage: stage, p_question: question }); }}>
    <fieldset disabled={busy}>
      <legend>Question of The Week</legend>
      <p className="studio-meta">Week beginning {formatWordDate(date)} · UTC</p>
      <label>Relationship stage<select aria-label="Relationship stage" value={stage} onChange={event => setStage(event.target.value)}>
        {Object.entries(STAGES).map(([key,value]) => <option key={key} value={key}>{value.label}</option>)}
      </select></label>
      <label>Question<textarea rows={3} maxLength={1000} value={question} onChange={event => setDrafts(current => ({ ...current,[stage]:event.target.value }))} /></label>
    </fieldset>
    <button className="btn btn-primary" disabled={busy || !question.trim()}>{existing ? 'Save question' : date > utcDateString() ? 'Schedule question' : 'Publish question'}</button>
  </form>;
}

function StudioCSVImport({ busy, onImport }) {
  const [selection, setSelection] = useState(null);
  const [reading, setReading] = useState(false);
  const revision = useRef(0);
  const choose = async event => {
    const file = event.target.files?.[0];
    const version = ++revision.current;
    setSelection(null);
    setReading(!!file);
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error('Choose a CSV smaller than 1 MB.');
      const parsed = parseStudioCSV(await file.text());
      if (version === revision.current) setSelection(parsed);
    } catch (error) {
      if (version === revision.current) setSelection({ rows: [], errors: [error.message] });
    } finally { if (version === revision.current) setReading(false); }
  };
  return <section className="studio-block">
    <h2>Import daily drafts</h2>
    <a className="conversation-text" download="daily-content-template.csv"
      href={'data:text/csv;charset=utf-8,' + encodeURIComponent(STUDIO_CSV_FIELDS.join(',') + '\r\n')}>Download CSV template</a>
    <label>CSV file<input type="file" accept=".csv,text/csv" disabled={busy} onChange={choose} /></label>
    {reading && <p role="status">Reading CSV…</p>}
    {selection && <>
      <p>{selection.rows.length} valid {selection.rows.length === 1 ? 'row' : 'rows'}</p>
      {selection.legacy && <p className="studio-meta">Scripture-only rows can be saved as drafts. Add a devotional before scheduling.</p>}
      {selection.errors.length > 0 && <ul className="studio-issues" aria-label="Import issues">
        {selection.errors.map(issue => <li key={issue}>{issue}</li>)}
      </ul>}
      {!!selection.rows.length && <ul className="studio-import-preview">{selection.rows.map(({ word }) => <li key={word.date}>
        <time>{word.date}</time> {word.reference} · {word.translation}
      </li>)}</ul>}
      <button type="button" className="btn btn-primary" disabled={busy || !selection.rows.length} onClick={async () => {
        if (await onImport(selection.rows)) setSelection(null);
      }}>Import {selection.rows.length} as drafts</button>
    </>}
  </section>;
}

function AdminStudio({ userId, onNav }) {
  usePageTitle('Admin Studio');
  const rpc = useStudioRPC(userId);
  const [permission, setPermission] = useState('loading');
  const [mode, setMode] = useState('calendar');
  const [day, setDay] = useState(utcDateString);
  const [view, setView] = useState('word');
  const [selectedWord, setSelectedWord] = useState('');
  const [calendar, setCalendar] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [batch, setBatch] = useState([]);
  const pending = useRef(false);
  const month = day.slice(0,7);
  useEffect(() => {
    let active = true;
    rpc('admin_studio_access').then(allowed => {
      if (active) setPermission(allowed ? 'allowed' : 'denied');
    }).catch(error => {
      if (active) setPermission(['PGRST202','42883'].includes(error.code) ? 'unavailable' : 'error');
    });
    return () => { active = false; };
  }, [rpc]);
  useEffect(() => {
    if (permission !== 'allowed') return;
    let active = true;
    rpc('admin_publishing_calendar',{ p_month: month + '-01' }).then(data => {
      if (active) setCalendar({ month, revision, ...data });
    }).catch(() => { if (active) setCalendar({ month, revision, error: true }); });
    return () => { active = false; };
  }, [permission,rpc,month,revision]);

  const mutate = async (name,args,label) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const data = await rpc(name,args);
      setNotice({ text: typeof label === 'function' ? label(data) : label });
      setRevision(value => value + 1);
      return true;
    } catch (error) {
      setNotice({ text: error.message || 'Could not save. Try again.', failed: true });
      return false;
    } finally { pending.current = false; setBusy(false); }
  };
  const selectDay = value => {
    if (!studioDateValid(value) || busy) return;
    setDay(value);
    setSelectedWord('');
    setBatch([]);
    setNotice(null);
  };
  const data = calendar?.month === month && calendar?.revision === revision ? calendar : null;
  const words = data?.words || [];
  const guide = data?.guidance || [];
  const weekly = data?.questions || [];
  const daily = words.filter(word => word.date === day);
  const word = daily.find(row => row.id === selectedWord) || daily.at(-1);
  const ready = words.filter(word => word.status === 'draft' && studioReady(word) && Date.parse(word.scheduled_at) > Date.now());
  const monthLength = new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
  const firstWeekday = (new Date(month + '-01T00:00:00Z').getUTCDay() + 6) % 7;

  return <div className="studio app-body">
    <header className="app-top"><div className="wrap">
      <Brand size={38} onClick={() => onNav('word')} />
      <button type="button" className="conversation-text" onClick={() => onNav('word')}>Return to Daily Word</button>
    </div></header>
    <main className="studio-main">
      <h1>Admin Studio</h1>
      {permission !== 'allowed' ? <p role="status">{{
        loading: 'Checking access…', denied: 'This account doesn’t have Admin Studio access.',
        unavailable: 'Admin Studio is waiting for the publishing migration.',
        error: 'Could not check Admin Studio access. Reload to try again.',
      }[permission]}</p> : <>
        <div className="studio-toolbar">
          <h2>Publishing</h2>
          <div className="studio-toggle" role="group" aria-label="Publishing view">
            <button className="chip" type="button" aria-pressed={mode === 'calendar'} disabled={busy} onClick={() => setMode('calendar')}>Calendar</button>
            <button className="chip" type="button" aria-pressed={mode === 'import'} disabled={busy} onClick={() => setMode('import')}>Import CSV</button>
          </div>
        </div>
        {notice && <p className={notice.failed ? 'studio-error' : 'studio-notice'} role={notice.failed ? 'alert' : 'status'}>{notice.text}</p>}
        {mode === 'import' ? <StudioCSVImport busy={busy} onImport={rows => mutate('admin_import_daily_drafts',{ p_rows: rows },result =>
          result.imported + ' drafts imported.' + (result.skipped?.length ? ' Existing dates skipped: ' + result.skipped.join(', ') + '.' : ''))} /> :
        !data ? <p role="status">Loading calendar…</p> :
        data.error ? <button className="conversation-text" type="button" onClick={() => setRevision(n => n+1)}>Retry calendar</button> : <>
          <section className="studio-block" aria-label="Publishing calendar">
            <div className="studio-toolbar">
              <label>Publication month<input aria-label="Publication month" type="month" value={month} disabled={busy}
                onChange={event => selectDay(event.target.value + '-01')} /></label>
              <button type="button" className="conversation-text" disabled={busy} onClick={() => selectDay(utcDateString())}>Today</button>
            </div>
            <div className="studio-month">
              {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name => <span className="studio-weekday" key={name}>{name}</span>)}
              {Array.from({ length: firstWeekday },(_,i) => <span key={'blank'+i} />)}
              {Array.from({ length: monthLength },(_,i) => {
                const date = month + '-' + String(i + 1).padStart(2,'0');
                const reading = words.filter(row => row.date === date).at(-1);
                const pairs = guide.filter(row => row.publish_on === date);
                const questionCount = weekly.filter(row => row.week_start === studioWeek(date)).length;
                const readingStatus = reading ? reading.status !== 'draft' ? reading.status : ready.some(row => row.id === reading.id) ? 'ready to schedule' : 'incomplete' : 'missing';
                const guidanceStatus = pairs.some(pair => !pair.is_draft) ? 'set' : pairs.length ? 'draft' : 'missing';
                return <button type="button" key={date} aria-pressed={date === day} disabled={busy}
                  aria-label={date + ', Daily Word ' + readingStatus + ', guidance ' + guidanceStatus + ', ' + questionCount + ' weekly questions'}
                  title={'Guidance ' + guidanceStatus + ' · ' + questionCount + ' weekly questions'} onClick={() => selectDay(date)}>
                  <b>{i + 1}</b><span className={'studio-day-state ' + (readingStatus === 'missing' ? 'missing' : '')}>{readingStatus}</span>
                  <span className="studio-day-extra" aria-hidden="true">Guidance {guidanceStatus} · {questionCount} weekly</span>
                </button>;
              })}
            </div>
            {!!ready.length && <details className="studio-batch">
              <summary>Bulk schedule ready drafts ({ready.length})</summary>
              {ready.map(row => <label key={row.id}><input type="checkbox" checked={batch.includes(row.id)} disabled={busy}
                onChange={event => setBatch(current => event.target.checked ? [...current,row.id] : current.filter(id => id !== row.id))} />
                {row.date} · {row.publication_time} {row.publishing_zone}</label>)}
              <button className="btn btn-primary" type="button" disabled={busy || !batch.length} onClick={async () => {
                if (await mutate('admin_schedule_daily_batch',{ p_ids: batch },count => count + ' readings scheduled.')) setBatch([]);
              }}>Schedule {batch.length} selected</button>
            </details>}
          </section>
          <section className="studio-block" aria-label="Edit date">
            <h2>{formatWordDate(day)}</h2>
            <div className="studio-toggle" role="group" aria-label="Content for this date">
              {[['word','Daily Word'],['guidance','Do & Don’t'],['question','Weekly Question']].map(([key,label]) =>
                <button type="button" className="chip" aria-pressed={view === key} disabled={busy} key={key} onClick={() => setView(key)}>{label}</button>)}
            </div>
            {view === 'word' && <>
              {daily.length > 1 && <label className="studio-select">Reading on this date<select value={word.id} onChange={event => setSelectedWord(event.target.value)}>
                {daily.map((item,i) => <option key={item.id} value={item.id}>{item.reference || 'Reading ' + (i+1)}</option>)}
              </select></label>}
              <StudioReadingEditor key={[day,word?.id,revision].join(':')} day={day} word={word} busy={busy}
                onSave={async (entry,schedule) => {
                  const saved = await mutate('admin_save_daily_word',{ p_entry:entry,p_schedule:schedule },
                    result => result.status === 'published' ? 'Published reading saved.' : result.status === 'scheduled' ? 'Daily Word scheduled.' : 'Draft saved.');
                  if (saved && entry.date !== day) { setDay(entry.date); setSelectedWord(''); setBatch([]); }
                }} />
            </>}
            {view === 'guidance' && <StudioGuidanceEditor key={day + revision} day={day} rows={guide.filter(row => row.publish_on === day)} busy={busy}
              onSave={(entry,draft) => mutate('admin_save_daily_guidance',{ p_entry:entry,p_draft:draft },draft ? 'Guidance draft saved.' : 'Guidance calendar updated.')} />}
            {view === 'question' && <StudioQuestionEditor key={day + revision} day={day} rows={weekly} busy={busy}
              onSave={entry => mutate('admin_save_weekly_question',entry,'Weekly question saved.')} />}
          </section>
        </>}
      </>}
    </main>
  </div>;
}
