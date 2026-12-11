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
const REACTIONS = [
  { id: 'praying',  label: 'Praying',  icon: 'hand-heart' },
  { id: 'with_you', label: 'With You', icon: 'heart' },
  { id: 'amen',     label: 'Amen',     icon: 'check' },
];
const APP_STORE_URL = (typeof CONFIG !== 'undefined' && CONFIG.APP_STORE_URL)
  ? CONFIG.APP_STORE_URL
  : 'https://apps.apple.com/us/app/christian-dating-dos-and-donts/id911295588';

function Icon({ name, className = '', label }) {
  return <i className={`icon icon-${name} ${className}`} aria-hidden={label ? undefined : 'true'} aria-label={label}></i>;
}

function Mono({ size = 40 }) {
  return <span className="mono" style={{ width: size, height: size, fontSize: size * 0.34 }} aria-hidden="true">D<i>&amp;</i>D</span>;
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

/* disabled: preview/teaser, nothing happens. locked: free member, tapping prompts the trial. */
function ReactionRow({ item, small, locked, disabled, onReact }) {
  return REACTIONS.map(r => (
    <button key={r.id} className={'react' + (small ? ' react-sm' : '') + (locked ? ' is-locked' : '')} aria-pressed={item.userReaction === r.id}
      disabled={disabled} aria-label={`${r.label}, ${item.reactions[r.id]}`}
      onClick={e => { e.stopPropagation(); !disabled && onReact && onReact(r.id); }}>
      <Icon name={r.icon} /><b>{item.reactions[r.id]}</b><span className="lbl">{r.label}</span>
    </button>
  ));
}

function OwnerActions({ onEdit, onDelete }) {
  return (
    <div className="owner-actions">
      <button type="button" className="owner-btn" onClick={e => { e.stopPropagation(); onEdit(); }}>Edit</button>
      <button type="button" className="owner-btn" onClick={e => { e.stopPropagation(); onDelete(); }}>Delete</button>
    </div>
  );
}

function PostItem({
  post,
  currentUserId = null,
  onReact,
  onReply,
  onReplyReact,
  onEditPost,
  onDeletePost,
  onEditReply,
  onDeleteReply,
  onRequirePro,
  locked = false,
  replyLocked = locked,
  teaser = false,
  hideActions = false,
}) {
  const [open, setOpen] = useState(false);
  const [focusReply, setFocusReply] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.body || '');
  const [saving, setSaving] = useState(false);
  const replies = post.replies || [];
  const interactive = !teaser;
  const kind = KINDS[post.category];
  const isOwner = !!(currentUserId && post.user_id && currentUserId === post.user_id);
  const toggle = () => interactive && setOpen(v => !v);
  const beginReply = (e) => {
    e.stopPropagation();
    if (!interactive) return;
    if (replyLocked) {
      if (onRequirePro) onRequirePro();
      else window.dispatchEvent(new CustomEvent('cddd:subscribe', { detail: { plan: 'annual' } }));
      return;
    }
    setOpen(true);
    setFocusReply(true);
  };
  const saveEdit = async () => {
    const body = draft.trim();
    if (!body || !onEditPost || saving) return;
    setSaving(true);
    const ok = await onEditPost(post.id, body);
    setSaving(false);
    if (ok) setEditing(false);
  };
  const remove = async () => {
    if (!onDeletePost || saving) return;
    if (!window.confirm('Delete this post?')) return;
    setSaving(true);
    await onDeletePost(post.id);
    setSaving(false);
  };
  return (
    <article className={'post' + (interactive && !open ? ' clickable' : '')} data-open={open}
      onClick={() => interactive && !open && setOpen(true)}>
      <header className="post-head" onClick={e => { if (open) { e.stopPropagation(); setOpen(false); } }} style={{ cursor: open ? 'pointer' : undefined }}>
        <div className="post-who"><b>{post.name}</b>{(STAGES[post.stage] || {}).label ? ` · ${(STAGES[post.stage] || {}).label}` : ''}</div>
        <div className="post-meta">
          {kind && <span className="post-kind"><Icon name={kind.icon} />{kind.label}</span>}
          <span className="post-time">{post.time}</span>
        </div>
        {interactive && (
          <button className="post-toggle" aria-expanded={open} aria-label={open ? 'Collapse replies' : 'Expand replies'}
            onClick={e => { e.stopPropagation(); toggle(); }}><Icon name="chevron-down" /></button>
        )}
      </header>
      {editing ? (
        <div className="post-edit" onClick={e => e.stopPropagation()}>
          <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={3} aria-label="Edit post" />
          <div className="sheet-actions">
            <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => { setEditing(false); setDraft(post.body || ''); }}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={!draft.trim() || saving} onClick={saveEdit}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        <p className="post-body">{post.body}</p>
      )}
      {!hideActions && (
        <div className="actions">
          <ReactionRow item={post} locked={locked} disabled={teaser} onReact={k => onReact && onReact(post.id, k)} />
          <button type="button" className="reply-action" disabled={teaser} onClick={beginReply}>
            <Icon name="message-circle" />Reply
          </button>
          <button className="replies-btn" aria-expanded={open} disabled={teaser} onClick={e => { e.stopPropagation(); toggle(); }}>
            {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
          </button>
          {isOwner && !teaser && !editing && (
            <OwnerActions
              onEdit={() => { setDraft(post.body || ''); setEditing(true); }}
              onDelete={remove}
            />
          )}
        </div>
      )}
      {open && (
        <Replies
          post={post}
          currentUserId={currentUserId}
          locked={locked}
          replyLocked={replyLocked}
          focusInput={focusReply}
          onFocusHandled={() => setFocusReply(false)}
          onRequirePro={onRequirePro}
          onReply={onReply}
          onReplyReact={onReplyReact}
          onEditReply={onEditReply}
          onDeleteReply={onDeleteReply}
        />
      )}
    </article>
  );
}

function Replies({
  post,
  currentUserId = null,
  locked,
  replyLocked = locked,
  focusInput = false,
  onFocusHandled,
  onRequirePro,
  onReply,
  onReplyReact,
  onEditReply,
  onDeleteReply,
}) {
  const [all, setAll] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const list = post.replies || [];
  const shown = all ? list : list.slice(0, 3);
  const hidden = list.length - 3;
  const saveReply = async (replyId) => {
    const body = draft.trim();
    if (!body || !onEditReply || saving) return;
    setSaving(true);
    const ok = await onEditReply(post.id, replyId, body);
    setSaving(false);
    if (ok) setEditingId(null);
  };
  const removeReply = async (replyId) => {
    if (!onDeleteReply || saving) return;
    if (!window.confirm('Delete this reply?')) return;
    setSaving(true);
    await onDeleteReply(post.id, replyId);
    setSaving(false);
  };
  return (
    <div className="replies" onClick={e => e.stopPropagation()}>
      {list.length === 0 && <p className="reply-empty">No replies yet. Be the first to encourage {post.name.split(' ')[0]}.</p>}
      {shown.map(r => {
        const isOwner = !!(currentUserId && r.user_id && currentUserId === r.user_id);
        return (
          <div className="reply" key={r.id}>
            <div className="post-head">
              <div className="post-who" style={{ flex: '0 1 auto' }}><b>{r.name}</b>{(STAGES[r.stage] || {}).label ? ` · ${(STAGES[r.stage] || {}).label}` : ''}</div>
              <span className="post-time" style={{ marginLeft: 'auto' }}>{r.time}</span>
            </div>
            {editingId === r.id ? (
              <div className="post-edit">
                <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={2} aria-label="Edit reply" />
                <div className="sheet-actions">
                  <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => setEditingId(null)}>Cancel</button>
                  <button type="button" className="btn btn-primary btn-sm" disabled={!draft.trim() || saving} onClick={() => saveReply(r.id)}>
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="post-body">{r.body}</p>
            )}
            <div className="actions">
              <ReactionRow item={r} small locked={locked} onReact={k => onReplyReact && onReplyReact(post.id, r.id, k)} />
              {isOwner && editingId !== r.id && (
                <OwnerActions
                  onEdit={() => { setEditingId(r.id); setDraft(r.body || ''); }}
                  onDelete={() => removeReply(r.id)}
                />
              )}
            </div>
          </div>
        );
      })}
      {!all && hidden > 0 && <button className="more-link" onClick={() => setAll(true)}>See {hidden} more {hidden === 1 ? 'reply' : 'replies'}</button>}
      <ReplyBox
        locked={replyLocked}
        focusInput={focusInput}
        onFocusHandled={onFocusHandled}
        onRequirePro={onRequirePro}
        onSubmit={t => onReply && onReply(post.id, t)}
      />
    </div>
  );
}

function ReplyBox({ locked, onSubmit, focusInput = false, onFocusHandled, onRequirePro }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);
  const MAX = 280;
  useEffect(() => {
    if (!focusInput || locked) return;
    inputRef.current?.focus();
    onFocusHandled?.();
  }, [focusInput, locked, onFocusHandled]);
  if (locked) return (
    <div className="reply-locked">
      <span>The Table is read-only for free members. Reply on Daily Word, or start a free trial.</span>
      <a href="#" onClick={e => {
        e.preventDefault();
        if (onRequirePro) onRequirePro();
        else window.dispatchEvent(new CustomEvent('cddd:subscribe', { detail: { plan: 'annual' } }));
      }}>Start free trial →</a>
    </div>
  );
  const submit = () => { const t = text.trim(); if (!t) return; onSubmit(t.slice(0, MAX)); setText(''); };
  const left = MAX - text.length;
  return (
    <div className="reply-box">
      <input
        ref={inputRef}
        value={text}
        maxLength={MAX}
        placeholder="Share encouragement..."
        aria-label="Write a reply"
        onChange={e => setText(e.target.value.replace(/@/g, ''))}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
      />
      {text && <span className={'reply-count' + (left <= 40 ? ' warn' : '')} aria-live="polite">{left}</span>}
      <button className="btn btn-primary btn-sm" disabled={!text.trim()} onClick={submit}>Post</button>
    </div>
  );
}

function Composer({ user, onSubmit }) {
  const [text, setText] = useState('');
  const [kind, setKind] = useState('prayer');
  const [open, setOpen] = useState(false);
  const initials = (user.name || 'Y')[0];
  const submit = () => { const t = text.trim(); if (!t) return; onSubmit({ body: t, category: kind, stage: user.stage }); setText(''); setOpen(false); };
  return (
    <div className="composer">
      <span className="avatar" aria-hidden="true">{initials}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <textarea rows={open ? 3 : 1} value={text} onChange={e => setText(e.target.value)} onFocus={() => setOpen(true)}
          placeholder="Share an encouragement, a prayer, a praise…" aria-label="Share with the Table" />
        {open && (
          <div className="composer-row rise">
            <div className="seg" role="group" aria-label="Post type">
              {['prayer', 'praise', 'wisdom'].map(k => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{KINDS[k].label}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-text btn-sm" onClick={() => { setText(''); setOpen(false); }}>Cancel</button>
              <button className="btn btn-primary btn-sm" disabled={!text.trim()} onClick={submit}>Share</button>
            </div>
          </div>
        )}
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

const BANNER_KEY = 'cddd:appBannerDismissed';
function AppBanner() {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(BANNER_KEY) === '1'; } catch (e) { return false; } });
  if (hidden) return null;
  return (
    <div className="app-banner" role="region" aria-label="App download">
      <div className="home-wrap">
        <button type="button" className="icon-btn" aria-label="Dismiss app download banner" onClick={() => { try { localStorage.setItem(BANNER_KEY, '1'); } catch (e) {} setHidden(true); }}><Icon name="x" /></button>
        <p><Icon name="smartphone" />Get the app</p>
        <div className="app-banner-platforms">
          <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">iOS download</a>
          {CONFIG.PLAY_STORE_URL
            ? <a href={CONFIG.PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">Android download</a>
            : <span>Android · Coming soon</span>}
        </div>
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

Object.assign(window, { STAGES, STAGE_ORDER, KINDS, REACTIONS, APP_STORE_URL, Icon, Mono, Brand, StageBadge, Filters, ReactionRow, PostItem, Replies, ReplyBox, Composer, UpgradeCard, SeatInvite, AppBanner, Toast, greeting, todayStr, isDailyWordPost });
