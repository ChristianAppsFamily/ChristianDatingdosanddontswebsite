const CHECKLIST_TABS = [['do', 'Do’s'], ['dont', 'Don’ts']];
const checklistTextKey = (text) => text.trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ');

async function fetchChecklist() {
  const catalog = await sb.from('checklist_suggestions').select('id,kind,text,category,stages').order('id');
  if (catalog.error) throw catalog.error;
  const items = [];
  const checked = new Set();
  const pageSize = 200;
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await sb.from('checklist_items')
      .select('id,owner_id,kind,text,sort_order,created_at,checklist_checks(item_id)')
      .order('sort_order').order('created_at').order('id').range(start, start + pageSize - 1);
    if (error) throw error;
    for (const { checklist_checks: checks, ...item } of data) {
      items.push(item);
      if (checks.length > 0) checked.add(item.id);
    }
    if (data.length < pageSize) break;
  }
  return { items, checked, suggestions: catalog.data };
}

function useSharedChecklist(userId, activeRoute) {
  const [state, setState] = useState({ data: null, unavailable: false });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const mounted = useRef(false);
  const revision = useRef(0);
  const pending = useRef(false);
  const refresh = React.useCallback(async () => {
    if (!sb || !mounted.current) return;
    const request = ++revision.current;
    try {
      const data = await fetchChecklist();
      if (mounted.current && request === revision.current) setState({ data, unavailable: false });
    } catch {
      if (mounted.current && request === revision.current) setState({ data: null, unavailable: true });
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    // Only fetch checklist data on the checklist route to avoid off-route load spikes.
    if (activeRoute) refresh();
    const onFocus = () => {
      if (activeRoute) refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      mounted.current = false;
      revision.current += 1;
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh, userId, activeRoute]);

  const save = async operation => {
    if (!state.data || pending.current) return false;
    pending.current = true;
    setSaving(true);
    setMessage('');
    try {
      const { error } = await operation();
      if (error) throw error;
      return true;
    } catch (error) {
      setMessage(error.code === '23505' ? 'That item is already on your list.' : 'Could not update your checklist. Try again.');
      return false;
    } finally {
      await refresh();
      pending.current = false;
      setSaving(false);
    }
  };

  return {
    ...state, refresh, saving, message,
    check: (itemId, on) => save(() => on
      ? sb.from('checklist_checks').upsert({ user_id: userId, item_id: itemId }, { onConflict: 'user_id,item_id', ignoreDuplicates: true })
      : sb.from('checklist_checks').delete().eq('user_id', userId).eq('item_id', itemId)),
    add: (kind, text) => save(() => sb.from('checklist_items').insert({ owner_id: userId, kind, text })),
    remove: itemId => save(() => sb.from('checklist_items').delete().eq('id', itemId).eq('owner_id', userId)),
  };
}

function DailyGuidance() {
  const day = usePublishingDay();
  const [record, setRecord] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true, request = 0;
    const load = async () => {
      const current = ++request;
      try {
        const pair = await dbFetchDailyGuidance(day);
        if (active && request === current) setRecord({ day, pair });
      } catch {
        if (active && request === current) setRecord({ day, failed: true });
      }
    };
    load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [day, attempt]);
  const result = record?.day === day ? record : null;
  return <section className="daily-guidance" aria-label="Daily guidance">
    <h1 className="devotional-heading">{formatWordDate(result?.pair?.publish_on || day)}</h1>
    {result?.pair && <GuidanceCarousel key={day} pair={result.pair} />}
    {result?.failed && <button type="button" className="conversation-text" onClick={() => retry(n => n + 1)}>Retry daily guidance</button>}
  </section>;
}

function GuidanceCarousel({ pair }) {
  const slides = useRef(null);
  const dots = useRef([]);
  const [index, setIndex] = useState(0);
  const labels = ['Do of the Day', 'Don’t of the Day'];
  const go = (to, moveFocus = false) => {
    const track = slides.current;
    track.scrollTo({ left: track.clientWidth * to, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    if (moveFocus) dots.current[to]?.focus({ preventScroll: true });
  };
  const onKey = event => {
    const target = { ArrowLeft: 0, ArrowRight: 1, Home: 0, End: 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    go(target, true);
  };
  return <div className="guidance-carousel" aria-roledescription="carousel" role="group" aria-label="Do and Don’t of the Day" onKeyDown={onKey}>
    <div className="guidance-track" ref={slides} onScroll={event => {
      const track = event.currentTarget;
      setIndex(Math.max(0, Math.min(1, Math.round(track.scrollLeft / track.clientWidth))));
    }}>
      {['do', 'dont'].map((kind, i) => <article key={kind} className={'guidance-card ' + kind} aria-hidden={i !== index}>
        <div><p className="guidance-label">{labels[i]}</p>
          <button className="guidance-arrow" type="button" tabIndex={i === index ? 0 : -1}
            aria-label={i === 0 ? 'Next: Don’t of the Day' : 'Previous: Do of the Day'} onClick={event => go(1 - i, event.detail === 0)}>
            <Icon name={i === 0 ? 'arrow-right' : 'arrow-left'} />
          </button>
        </div>
        <h2>{pair[kind + '_headline']}</h2>
        <p>{pair[kind + '_guidance']}</p>
        <cite>{pair[kind + '_scripture']}</cite>
      </article>)}
    </div>
    <div className="guidance-dots" role="group" aria-label="Choose guidance card">
      {labels.map((label, i) => <button key={label} ref={el => { dots.current[i] = el; }} type="button"
        aria-label={label} aria-pressed={i === index} onClick={() => go(i)}><span /></button>)}
    </div>
  </div>;
}

function ChecklistPage({ stage, accountId, checklist }) {
  const [kind, setKind] = useState('do');
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { data, unavailable, saving, message } = checklist;
  const items = data?.items ?? [];
  const visible = items.filter(item => item.kind === kind);
  const checked = data?.checked ?? new Set();
  const completed = items.filter(item => checked.has(item.id)).length;
  const percent = items.length ? Math.round(completed / items.length * 100) : 0;
  const onList = new Set(visible.map(item => checklistTextKey(item.text)));
  const suggestions = (data?.suggestions ?? []).filter(item => item.kind === kind);
  const forYou = suggestions.filter(item => item.stages.includes(stage));
  const general = suggestions.filter(item => item.stages.length === 0);
  const categories = [...new Set(general.map(item => item.category))];
  const label = kind === 'do' ? 'Do' : 'Don’t';
  const addItem = async (event) => {
    event.preventDefault();
    if (draft.trim() && await checklist.add(kind, draft.trim())) { setDraft(''); setAdding(false); }
  };
  const suggestionGroup = (heading, rows) => rows.length > 0 && (
    <section className="checklist-group" key={heading}>
      <h3>{heading}</h3>
      <ul className="checklist-list">
        {rows.map(item => {
          const added = onList.has(checklistTextKey(item.text));
          return (
            <li key={item.id} className="checklist-row">
              <span>{item.text}</span>
              <button type="button" className="btn btn-line btn-sm" disabled={added || saving}
                aria-label={added ? item.text + ' added' : 'Add ' + item.text}
                onClick={() => checklist.add(kind, item.text)}>{added ? 'Added' : 'Add'}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <main className="checklist-page">
      <DailyGuidance />
      <h2 className="devotional-heading">My Do’s &amp; Don’ts</h2>
      {!data ? (
        <section>
          <p role="status">{unavailable ? 'The checklist is unavailable right now.' : 'Loading your checklist…'}</p>
          {unavailable && <button type="button" className="btn btn-line btn-sm" onClick={checklist.refresh}>Try again</button>}
        </section>
      ) : (
        <>
          <div className="checklist-progress">
            <div aria-live="polite">{completed} of {items.length} checked</div>
            <progress aria-label="Checklist completion" value={percent} max="100" />
          </div>
          <div role="group" className="checklist-kinds" aria-label="Checklist category">
            {CHECKLIST_TABS.map(([key, name]) => {
              return <button key={key} type="button" className="chip" aria-pressed={kind === key} disabled={saving}
                onClick={() => { setKind(key); setDraft(''); setAdding(false); }}>{name}</button>;
            })}
          </div>
          <ul className="checklist-list">
            {visible.map(item => (
              <li className="checklist-row" key={item.id}>
                <label><input type="checkbox" checked={checked.has(item.id)} disabled={saving}
                  onChange={event => checklist.check(item.id, event.target.checked)} />{item.text}</label>
                {item.owner_id === accountId && <button type="button" className="btn btn-text btn-sm" disabled={saving}
                  aria-label={'Remove ' + item.text}
                  onClick={() => { if (window.confirm('Remove this item from your list?')) checklist.remove(item.id); }}>Remove</button>}
              </li>
            ))}
            <li className="checklist-row checklist-add">
              {adding ? <form onSubmit={addItem}>
                <input aria-label={'Add your own ' + label} placeholder={'Add your own ' + label} className="input" autoFocus
                  value={draft} maxLength={120} disabled={saving} onChange={event => setDraft(event.target.value)} />
                <button className="btn btn-primary btn-sm" disabled={!draft.trim() || saving}>Add</button>
                <button type="button" className="conversation-text" aria-label="Cancel" onClick={() => setAdding(false)}><Icon name="x" /></button>
              </form> : <button type="button" className="conversation-text" onClick={() => setAdding(true)}><Icon name="plus" />Add your own {label}</button>}
            </li>
          </ul>
          {message && <p role="alert" className="hint">{message}</p>}
          <button type="button" className="conversation-text checklist-browse" aria-expanded={showSuggestions}
            onClick={() => setShowSuggestions(!showSuggestions)}><Icon name="lightbulb" />{showSuggestions ? 'Hide suggestions' : 'Browse suggestions'}<Icon name="chevron-right" /></button>
          {showSuggestions && (
            <div className="checklist-suggestions">
              <h2>Suggestions</h2>
              {suggestionGroup('For you · ' + (STAGES[stage]?.label ?? ''), forYou)}
              {categories.map(category => suggestionGroup(category, general.filter(item => item.category === category)))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
