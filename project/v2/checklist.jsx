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

function ChecklistPage({ stage, accountId, checklist }) {
  const [kind, setKind] = useState('do');
  const [draft, setDraft] = useState('');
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
    if (draft.trim() && await checklist.add(kind, draft.trim())) setDraft('');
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
      <h1 className="display">Do’s &amp; Don’ts</h1>
      {!data ? (
        <section>
          <p role="status">{unavailable ? 'The checklist is unavailable right now.' : 'Loading your checklist…'}</p>
          {unavailable && <button type="button" className="btn btn-line btn-sm" onClick={checklist.refresh}>Try again</button>}
        </section>
      ) : (
        <>
          <div className="checklist-progress">
            <div aria-live="polite"><strong>{completed} of {items.length} completed</strong><span>{percent}%</span></div>
            <progress aria-label="Checklist completion" value={percent} max="100" />
          </div>
          <div role="group" className="checklist-kinds" aria-label="Checklist category">
            {CHECKLIST_TABS.map(([key, name]) => {
              const group = items.filter(item => item.kind === key);
              const count = group.filter(item => checked.has(item.id)).length;
              return <button key={key} type="button" className="chip" aria-pressed={kind === key} disabled={saving}
                onClick={() => { setKind(key); setDraft(''); }}>{name} ({count}/{group.length})</button>;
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
          </ul>
          <form className="checklist-add" onSubmit={addItem}>
            <label htmlFor="personal-checklist-item">Add your own {label}</label>
            <div>
              <input id="personal-checklist-item" className="input" value={draft} maxLength={120} disabled={saving}
                onChange={event => setDraft(event.target.value)} />
              <button className="btn btn-primary btn-sm" disabled={!draft.trim() || saving}>Add item</button>
            </div>
          </form>
          {message && <p role="alert" className="hint">{message}</p>}
          <button type="button" className="btn btn-line btn-sm" aria-expanded={showSuggestions}
            onClick={() => setShowSuggestions(!showSuggestions)}>{showSuggestions ? 'Hide suggestions' : 'Browse suggestions'}</button>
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
