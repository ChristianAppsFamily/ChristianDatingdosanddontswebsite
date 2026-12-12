/* ui.jsx — shared v2 components */
const { useState, useEffect, useRef, useMemo } = React;

const STAGES = {
  seeking:  { id: 'seeking',  label: 'Seeking',       icon: 'compass',         note: 'Single, trusting God' },
  dating:   { id: 'dating',   label: 'Dating',        icon: 'messages-square', note: 'In a relationship' },
  engaged:  { id: 'engaged',  label: 'Engaged',       icon: 'calendar-check',  note: 'Preparing for marriage' },
  starting: { id: 'starting', label: 'Starting Over', icon: 'sunrise',         note: 'New season after loss' },
};
const STAGE_ORDER = ['seeking', 'dating', 'engaged', 'starting'];
const KINDS = {
  prayer: { label: 'Prayer Request', icon: 'hand-heart' },
  praise: { label: 'Praise Report', icon: 'sun' },
  word:   { label: 'Daily Word', icon: 'book-open' },
  wisdom: { label: 'Wisdom', icon: 'lightbulb' },
};
const APP_STORE_URL = (typeof CONFIG !== 'undefined' && CONFIG.APP_STORE_URL)
  ? CONFIG.APP_STORE_URL
  : 'https://apps.apple.com/us/app/christian-dating-dos-and-donts/id911295588';

function Icon({ name, className = '', label }) {
  return <i className={`icon icon-${name} ${className}`} aria-hidden={label ? undefined : 'true'} aria-label={label}></i>;
}

function Mono({ size = 40 }) {
  return <img className="mono" src="/brand/ampersand.png" width={size} height={size} style={{ width: size, height: size }} alt="" />;
}

function Brand({ onClick, size = 40, compact = false }) {
  return (
    <button className="brand" onClick={onClick} aria-label="Christian Dating Do's and Don'ts home">
      <Mono size={size} />
      {!compact && <span className="wordmark"><small>Christian Dating</small><b>Do's <i>&amp;</i> Don'ts</b></span>}
    </button>
  );
}

function StageBadge({ stage, large }) {
  const s = STAGES[stage];
  if (!s) return null;
  return <span className={'stage' + (large ? ' stage-lg' : '')} data-s={stage}>{s.label}</span>;
}

function Filters({ value, onChange }) {
  const opts = [
    { id: 'all', label: 'All' },
    { id: 'word', label: 'Daily Word' },
    ...STAGE_ORDER.map(id => ({ id, label: STAGES[id].label })),
  ];
  return (
    <div className="filters" role="toolbar" aria-label="Filter The Table">
      {opts.map(o => (
        <button key={o.id} className="chip" aria-pressed={value === o.id} onClick={() => onChange(o.id)} data-s={o.id}>
          {o.id !== 'all' && o.id !== 'word' && <span className="dot" style={{ background: 'var(--stage-dot)' }}></span>}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function isDailyWordPost(post) {
  return !!(post && (post.daily_word_id || post.category === 'word'));
}

function Composer({ user, onSubmit }) {
  const [text, setText] = useState('');
  const [kind, setKind] = useState('prayer');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const submit = async () => {
    const body = text.trim();
    if (!body || pending.current) return;
    pending.current = true;
    setSaving(true);
    setFailed(false);
    try {
      if (await onSubmit({ body, category: kind, stage: user.stage })) {
        setText('');
        setOpen(false);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  return (
    <div className="composer">
      <UserAvatar name={user.name} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <textarea rows={open ? 3 : 1} value={text} readOnly={saving} onChange={e => setText(e.target.value)} onFocus={() => setOpen(true)}
          placeholder="Share an encouragement, a prayer, a praise…" aria-label="Share with the Table" />
        {open && (
          <div className="composer-row rise">
            <div className="seg" role="group" aria-label="Post type">
              {['prayer', 'praise', 'wisdom'].map(k => <button key={k} aria-pressed={kind === k} disabled={saving} onClick={() => setKind(k)}>{KINDS[k].label}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-text btn-sm" disabled={saving} onClick={() => { setText(''); setOpen(false); setFailed(false); }}>Cancel</button>
              <button className="btn btn-primary btn-sm" disabled={saving || !text.trim()} onClick={submit}>Share</button>
            </div>
          </div>
        )}
        {failed && <p className="conversation-error" role="alert">Could not share. Your draft is still here. Try again.</p>}
      </div>
    </div>
  );
}

/* Shown to free members in place of a Pro Table feature (composer / reply / react). */
function UpgradeCard({
  onSubscribe,
  trialUsed = false,
  title = 'Grab your seat at The Table and join the conversation today!',
  body = 'Connect with Christians navigating dating, relationships, and faith together. Share your story, encourage others, and be part of the conversation.',
}) {
  return (
    <section className="upgrade-card" aria-labelledby="up-h">
      <span className="lock"><Icon name="lock" /></span>
      <div className="upgrade-body">
        <h3 id="up-h">{title}</h3>
        <p>
          {body}
          {trialUsed ? ' Your membership renews until you cancel.' : ' Start with 7 days free.'}
        </p>
        <div className="row">
          <button className="btn btn-primary btn-sm" onClick={() => onSubscribe('annual')}>{trialUsed ? 'Rejoin' : 'Start free trial'} · $69/year</button>
          <button className="btn btn-line btn-sm" onClick={() => onSubscribe('monthly')}>$7.99/month</button>
        </div>
        <small>{trialUsed ? 'Cancel anytime from Manage billing.' : '7-day free trial. Card required. Cancel anytime. Save about 28% with annual.'}</small>
      </div>
    </section>
  );
}

function SeatInvite({ open, onClose, onSubscribe, trialUsed = false }) {
  if (!open) return null;
  return (
    <div className="seat-invite" role="dialog" aria-modal="true" aria-labelledby="seat-h" onClick={onClose}>
      <div className="seat-invite-card" onClick={e => e.stopPropagation()}>
        <button className="icon-btn seat-invite-close" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
        <UpgradeCard
          onSubscribe={(plan) => { onSubscribe(plan); onClose(); }}
          trialUsed={trialUsed}
          title="Grab your seat at The Table and join the conversation today!"
          body="Connect with Christians navigating dating, relationships, and faith together. Share your story, encourage others, and be part of the conversation. Journal and reading The Table stay free."
        />
      </div>
    </div>
  );
}

function Toast({ msg }) {
  if (!msg) return null;
  return <div className="toast" role="status"><Icon name="check" />{msg}</div>;
}

function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'Peace tonight';
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  if (h < 21) return 'Good Evening';
  return 'Peace tonight';
}
const todayStr = (d = new Date()) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

Object.assign(window, { STAGES, STAGE_ORDER, KINDS, APP_STORE_URL, Icon, Mono, Brand, StageBadge, Filters, Composer, UpgradeCard, SeatInvite, Toast, greeting, todayStr, isDailyWordPost });
