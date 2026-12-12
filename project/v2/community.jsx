/* Shared conversation and pagination for Daily Word and The Table. */
function useCommunityFeed(account, feed, wordId, filter) {
  const scope = useMemo(() => ({ account, feed, wordId, filter, revision: 0, loading: false }), [account, feed, wordId, filter]);
  const active = useRef(scope);
  active.current = scope;
  const [state, setState] = useState(null);
  const data = state?.scope === scope ? state : null;

  const update = (transform) => {
    if (active.current !== scope) return;
    scope.revision++;
    setState(current => current?.scope === scope ? transform(current) : current);
  };

  const load = async ({ more = false, quiet = false, cursor = null } = {}) => {
    if (!scope.feed || !account.id || scope.loading || active.current !== scope) return;
    scope.loading = true;
    const revision = scope.revision;
    setState(current => {
      if (quiet) return current;
      if (more && current?.scope === scope) return { ...current, loadingMore: true, moreError: false };
      return { scope, items: [], total: 0, next: null, status: 'loading' };
    });
    try {
      const page = await dbFetchPosts(account.id, { wordId, filter, cursor, table: feed === 'table' });
      if (active.current !== scope || scope.revision !== revision) return;
      setState(current => ({
        scope, status: 'ready', next: page.next, nested: page.nested,
        total: more ? current.total : page.total,
        items: more ? [...current.items, ...page.items.filter(item => !current.items.some(row => row.id === item.id))] : page.items,
      }));
    } catch (error) {
      console.error('[community] load', error);
      if (active.current !== scope || scope.revision !== revision || quiet) return;
      setState(current => more
        ? { ...current, moreError: true, loadingMore: false }
        : { scope, items: [], total: 0, next: null, status: 'error' });
    } finally {
      scope.loading = false;
      if (active.current === scope && more) {
        setState(current => current?.scope === scope && current.loadingMore ? { ...current, loadingMore: false } : current);
      }
    }
  };

  useEffect(() => {
    if (!feed || !account.id) return;
    load();
    const onFocus = () => load({ quiet: true });
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [scope]);

  return {
    items: data?.items || [],
    total: data?.total || 0,
    status: data?.status || 'loading',
    nested: !!data?.nested,
    hasMore: !!data?.next,
    loadingMore: !!data?.loadingMore,
    moreError: !!data?.moreError,
    update,
    retry: () => load(),
    more: () => data?.next && load({ more: true, cursor: data.next }),
  };
}

function UserAvatar({ name, size = '', stage }) {
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(part => [...part][0]).join('').toUpperCase() || '•';
  return <span className={'conversation-avatar' + (size ? ' ' + size : '')} data-s={stage} aria-hidden="true">{initials}</span>;
}

function ReactionIcon({ kind }) {
  let design;
  if (kind === 'with_you') {
    design = <path d="M20.8 4.8a5.3 5.3 0 0 0-7.5 0L12 6.1l-1.3-1.3a5.3 5.3 0 0 0-7.5 7.5l1.3 1.3L12 21l7.5-7.4 1.3-1.3a5.3 5.3 0 0 0 0-7.5Z" />;
  } else if (kind === 'praying') {
    design = <>
      <path d="M12 3a1.3 1.3 0 0 0-2.5-.5L6.7 10a8.6 8.6 0 0 0-.6 3.1v2L3 19l4.5 2.6 3.3-4.1a5.2 5.2 0 0 0 1.2-3.3V3Z" />
      <path d="M12 3a1.3 1.3 0 0 1 2.5-.5l2.8 7.5a8.6 8.6 0 0 1 .6 3.1v2l3.1 3.9-4.5 2.6-3.3-4.1a5.2 5.2 0 0 1-1.2-3.3V3Z" />
      <path d="m6.1 15.2 3.3 2.2m8.5-2.2-3.3 2.2" fill="none" />
    </>;
  } else {
    design = <>
      <path d="M4 21v-3.3a4 4 0 0 1-1.2-2.2L2 12a1.05 1.05 0 0 1 2-.6l.8 1.8V6a1 1 0 0 1 2 0v4.6M6.8 6V4.2a1 1 0 0 1 2 0V11m0-4.8a1 1 0 0 1 2 0v7.7c0 1.4-.5 2.7-1.5 3.8V21Z" />
      <path d="M20 21v-3.3a4 4 0 0 0 1.2-2.2L22 12a1.05 1.05 0 0 0-2-.6l-.8 1.8V6a1 1 0 0 0-2 0v4.6M17.2 6V4.2a1 1 0 0 0-2 0V11m0-4.8a1 1 0 0 0-2 0v7.7c0 1.4.5 2.7 1.5 3.8V21Z" />
    </>;
  }

  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{design}</svg>;
}

function ReactionButton({ kind, label, count = 0, pressed, onClick, disabled = false }) {
  return <button type="button" className="conversation-reaction" data-kind={kind} aria-pressed={pressed}
    aria-label={count ? `${label}, ${count}` : label} title={label} disabled={disabled} onClick={onClick}>
    <ReactionIcon kind={kind} />
    {count > 0 && <span aria-hidden="true">{count}</span>}
  </button>;
}

function ReactionRow({ item, onReact }) {
  return [
    ['with_you', 'Like'], ['praying', 'Praying'], ['amen', 'Amen'],
  ].map(([kind, label]) => (
    <ReactionButton key={kind} kind={kind} label={label} count={item.reactions[kind]}
      pressed={item.userReaction === kind} onClick={() => onReact(kind)} />
  ));
}

function CommentOverflowMenu({ own, onEdit, onDelete, onReport }) {
  const menu = useRef(null);
  const close = () => { menu.current.open = false; menu.current.querySelector('summary').focus(); };
  const action = (callback) => () => { close(); callback(); };
  return <details className="conversation-menu" ref={menu}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
    onKeyDown={event => { if (event.key === 'Escape' && menu.current.open) close(); }}>
    <summary aria-label="Comment options" title="Comment options"><Icon name="ellipsis" /></summary>
    <div>
      {own ? <>
        <button type="button" onClick={action(onEdit)}>Edit</button>
        <button type="button" onClick={action(onDelete)}>Delete</button>
      </> : <button type="button" onClick={action(onReport)}>Report</button>}
    </div>
  </details>;
}

function CommentItem({ item, parentId, user, h, onReplyTo, showCategory, topPost = false, actions, categoryLink, small = false }) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  const message = useRef(null);
  useEffect(() => {
    if (!topPost || expanded || editing || !message.current) return;
    const element = message.current;
    const check = () => setClamped(element.scrollHeight > element.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [item.body, expanded, topPost, editing]);
  const own = item.user_id === user.id;
  const stage = STAGES[item.stage]?.label;
  const name = item.name || 'Anonymous';
  const kind = (showCategory || topPost) && KINDS[item.category];
  const onReact = reaction => parentId ? h.replyReact(parentId, item.id, reaction) : h.react(item.id, reaction);
  const onSave = async (event) => {
    event.preventDefault();
    if (saving || !body.trim()) return;
    setSaving(true);
    const ok = await (parentId ? h.editReply(parentId, item.id, body.trim()) : h.editPost(item.id, body.trim()));
    setSaving(false);
    if (ok) setEditing(false);
  };
  const remove = () => {
    if (window.confirm(parentId ? 'Delete this reply?' : 'Delete this comment?')) {
      if (parentId) h.deleteReply(parentId, item.id);
      else h.deletePost(item.id);
    }
  };
  return <article className={'conversation-item' + (small || parentId && !topPost ? ' is-reply' : '') + (topPost ? ' table-original' : '')} id={'comment-' + item.id}>
    <UserAvatar name={name} size={topPost ? 'large' : small || parentId ? 'small' : ''} stage={topPost ? item.stage : undefined} />
    <div className="conversation-body">
      <header className="conversation-author">
        <div><b>{name}</b><p>{[stage, item.time, !topPost && kind?.label].filter(Boolean).join(' · ')}</p></div>
        {!editing && <CommentOverflowMenu own={own} onEdit={() => { setBody(item.body); setEditing(true); }}
          onDelete={remove} onReport={() => h.report(parentId || item.id, parentId ? item.id : null)} />}
      </header>
      {topPost && kind && (categoryLink
        ? <a className="table-category" href={categoryLink.href} onClick={categoryLink.onClick}>{kind.label}</a>
        : <p className="table-category">{kind.label}</p>)}
      {editing ? (
        <form className="conversation-edit" onSubmit={onSave}>
          <textarea autoFocus aria-label={parentId ? 'Edit reply' : 'Edit comment'} value={body} onChange={e => setBody(e.target.value)} />
          <div className="sheet-actions">
            <button type="button" className="btn btn-line btn-sm" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" disabled={saving || !body.trim()}>Save</button>
          </div>
        </form>
      ) : <>
        <p ref={message} className={'conversation-message' + (topPost && !expanded ? ' is-clamped' : '')}>{item.body}</p>
        {topPost && clamped && <button className="conversation-text table-read-more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Show less' : 'Read more'}</button>}
      </>}
      <div className="conversation-actions">
        <ReactionRow item={item} onReact={onReact} />
        {topPost ? actions : onReplyTo && <button type="button" className="conversation-text" onClick={() => onReplyTo(parentId || item.id, name)}>Reply</button>}
      </div>
    </div>
  </article>;
}

function PostItem({ post, user, h, onReplyTo, showCategory }) {
  const [visible, setVisible] = useState(INITIAL_REPLIES);
  const [dismissedReply, setDismissedReply] = useState(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState(false);
  const pinned = post.latestReply && post.latestReply !== dismissedReply ? post.latestReply : null;
  const replies = post.replies.filter((reply, index) => index < visible || reply.id === pinned);
  const remaining = Math.max(0, post.replyCount - replies.length);

  const showMore = async () => {
    if (loading) return;
    setProblem(false);
    const next = visible + REPLY_PAGE_SIZE;
    if (post.replies.length < Math.min(next, post.replyCount)) {
      setLoading(true);
      const ok = await h.moreReplies(post);
      setLoading(false);
      if (!ok) { setProblem(true); return; }
    }
    setVisible(next);
  };

  return <div className="conversation-thread">
    <CommentItem item={post} user={user} h={h} onReplyTo={onReplyTo} showCategory={showCategory} />
    {replies.length > 0 && <div className="conversation-replies" id={'replies-' + post.id}>
      {replies.map(reply => <CommentItem key={reply.id} item={reply} parentId={post.id} user={user} h={h} onReplyTo={onReplyTo} />)}
    </div>}
    {(remaining > 0 || replies.length > INITIAL_REPLIES) && <div className="conversation-more">
      {remaining > 0 && <button className="conversation-text" type="button" onClick={showMore} disabled={loading}
        aria-controls={replies.length ? 'replies-' + post.id : undefined}>
        {loading ? 'Loading…' : `View ${remaining} more ${remaining === 1 ? 'reply' : 'replies'}`}
      </button>}
      {replies.length > INITIAL_REPLIES && <button className="conversation-text" type="button" onClick={() => {
        setVisible(INITIAL_REPLIES);
        setDismissedReply(post.latestReply);
      }}>Hide additional replies</button>}
      {problem && <p role="alert">Could not load replies. Try again.</p>}
    </div>}
  </div>;
}

function CommentComposer({ user, reply, setReply, submit, reveal, disabled, active = true, focusToken, table = false }) {
  const [comment, setComment] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const input = useRef(null);
  const pending = useRef(false);
  const value = reply ? replyBody : comment;

  React.useLayoutEffect(() => {
    const field = input.current;
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 'px';
  }, [value, reply, active]);
  useEffect(() => { if (active && (reply || focusToken)) input.current.focus({ preventScroll: true }); }, [active, reply, focusToken]);

  const send = async event => {
    event.preventDefault();
    if (disabled || pending.current || !value.trim()) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const item = await submit(value.trim(), reply?.id, reply?.commentId);
      if (!item?.id) throw new Error('Send failed');
      if (reply) { setReplyBody(''); setReply(current => current === reply ? null : current); }
      else setComment('');
      reveal(item.id);
    } catch {
      setError('Could not send. Your draft is still here. Try again.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  return <form className="conversation-composer" onSubmit={send} hidden={!active}>
    {reply && <div className="conversation-context"><span>Replying to {reply.name}</span>
      <button type="button" aria-label="Cancel reply" disabled={saving} onClick={() => { setReply(null); setError(''); }}><Icon name="x" /></button>
    </div>}
    <div className="conversation-input-row">
      <UserAvatar name={user.name} />
      <textarea ref={input} aria-label={reply ? 'Write a reply' : 'Write a comment'} rows={1} maxLength={reply ? 280 : undefined}
        placeholder={reply ? (table ? 'Write a reply...' : 'Write a reply…') : (table ? 'Write a comment...' : 'Write a comment…')} value={value} readOnly={saving}
        onChange={event => reply ? setReplyBody(event.target.value.replace(/@/g, '')) : setComment(event.target.value)} />
      <button className="conversation-send" type="submit" aria-label={reply ? 'Send reply' : 'Send comment'}
        disabled={disabled || saving || !value.trim()}><Icon name="send" /></button>
    </div>
    {error && <p className="conversation-error" role="alert">{error}</p>}
  </form>;
}

function CommentsPanel({ user, feed, h, items = feed.items, daily = false, canReply, empty }) {
  const [reply, setReply] = useState(null);
  const [showId, setShowId] = useState(null);
  const list = useRef(null);
  useEffect(() => {
    if (!showId) return;
    const node = document.getElementById('comment-' + showId);
    if (node && list.current?.contains(node)) {
      if (daily) {
        const bounds = list.current.getBoundingClientRect();
        const item = node.getBoundingClientRect();
        if (item.bottom > bounds.bottom || item.top < bounds.top) list.current.scrollTop += item.top - bounds.top;
      } else {
        node.scrollIntoView({ block: 'nearest' });
      }
      setShowId(null);
    }
  }, [showId, items, daily]);

  const onReplyTo = (id, name) => {
    if (!canReply) { h.openSeat?.(); return; }
    setReply({ id, name });
  };

  return <section className={'conversation-panel' + (daily ? ' is-daily' : '')} aria-label={daily ? 'Comments' : 'The Table posts'}>
    {daily && <header className="conversation-heading"><h2>Comments</h2>{feed.status === 'ready' && <span aria-label={`${feed.total} comments`}>{feed.total}</span>}</header>}
    <div className="conversation-list" ref={list} tabIndex={daily ? 0 : undefined} role={daily ? 'region' : undefined} aria-label={daily ? 'Comment list' : undefined}>
      {feed.status === 'loading' && <div className="conversation-skeleton" role="status"><span className="sr-only">Loading comments…</span><i /><i /></div>}
      {feed.status === 'error' && <p className="conversation-status" role="alert">Could not load {daily ? 'comments' : 'posts'}. <button type="button" className="conversation-text" onClick={feed.retry}>Try again</button></p>}
      {feed.status === 'ready' && items.length === 0 && <p className="conversation-status">{empty || 'Be the first to share a thought.'}</p>}
      {items.map(post => <PostItem key={post.id} post={post} user={user} h={h} onReplyTo={onReplyTo} showCategory={!daily} />)}
      {feed.hasMore && <div className="conversation-load"><button className="conversation-text" type="button" disabled={feed.loadingMore} onClick={feed.more}>
        {feed.loadingMore ? 'Loading…' : feed.moreError ? 'Try loading more again' : daily ? 'Load more comments' : 'Load more posts'}
      </button></div>}
    </div>
    {(daily && h.comment || reply) && <CommentComposer user={user} reply={reply} setReply={setReply} reveal={setShowId}
      disabled={feed.status !== 'ready'}
      submit={(body, parent) => parent ? h.reply(parent, body) : h.comment(body)} />}
  </section>;
}
