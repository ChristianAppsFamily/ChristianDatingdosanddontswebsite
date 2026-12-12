/* The Table keeps each conversation and its draft inside the original post. */
const TABLE_QUICK_CATEGORIES = ['question', 'prayer', 'praise'];

function TableDialog({ children, heading, onClose, working = false, dirty = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const origin = document.activeElement;
    element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      if (origin?.isConnected) origin.focus({ preventScroll: true });
    };
  }, []);
  const close = () => {
    if (working || (dirty && !window.confirm('Discard this draft?'))) return;
    onClose();
  };
  return <dialog ref={dialog} className="table-dialog" aria-labelledby="table-dialog-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <header>
      <h2 id="table-dialog-title">{heading}</h2>
      <button type="button" className="conversation-text" aria-label="Close" disabled={working} onClick={close}><Icon name="x" /></button>
    </header>
    {children}
  </dialog>;
}

function MembershipInvitation({ eligible, open, contextual = false }) {
  return <aside className={'table-invitation' + (contextual ? ' is-contextual' : '')} aria-label="Pro membership invitation">
    <div><h2>Join the conversation.</h2><p>Post, react and reply with Pro.</p>
      {eligible && <small>7-day free trial</small>}
    </div>
    <button type="button" className="btn btn-primary" onClick={open}>Try Pro</button>
  </aside>;
}

function TablePlanDialog({ eligible, onChoose, onClose }) {
  return <TableDialog heading="Explore Pro" onClose={onClose}>
    <p className="table-plan-summary">{eligible
      ? '7 days free. Card required. Your membership renews at your selected price after the trial. Cancel anytime.'
      : 'Card required. Your membership renews at your selected price. Cancel anytime.'}</p>
    <div className="table-plan-options">
      <button type="button" className="btn btn-primary" onClick={() => { onClose(); onChoose('monthly'); }}>Continue · $7.99/month</button>
      <button type="button" className="btn btn-line" onClick={() => { onClose(); onChoose('annual'); }}>Continue · $69/year</button>
    </div>
  </TableDialog>;
}

function PostComposer({ user, available, open }) {
  return <section className="table-post-composer" aria-label="Create a post">
    <button className="table-composer-open" type="button" onClick={() => open('prayer')}>
      <UserAvatar name={user.name} /><span className="table-composer-placeholder">What's on your heart?</span>
      <span className="table-plus" aria-hidden="true"><Icon name="plus" /></span>
    </button>
    <div className="table-quick-categories">
      {TABLE_QUICK_CATEGORIES.map(category => <button type="button" key={category}
        disabled={category === 'question' && !available} title={category === 'question' && !available ? 'Question posting is currently unavailable' : undefined}
        onClick={() => open(category)}><Icon name={KINDS[category].icon} />{KINDS[category].label}</button>)}
    </div>
  </section>;
}

function CreatePostModal({ user, available, category, onSubmit, onClose, reveal }) {
  const [kind, setKind] = useState(category);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState(false);
  const [working, setWorking] = useState(false);
  const pending = useRef(false);
  const submit = async event => {
    event.preventDefault();
    if (!draft.trim() || pending.current) return;
    pending.current = true;
    setWorking(true);
    setProblem(false);
    let post;
    try {
      post = await onSubmit({ body: draft.trim(), category: kind, stage: user.stage });
      if (!post) setProblem(true);
    } catch {
      setProblem(true);
    } finally {
      pending.current = false;
      setWorking(false);
    }
    if (post) { onClose(); reveal(post.id); }
  };
  return <TableDialog heading="Create post" onClose={onClose} working={working} dirty={!!draft.trim()}>
    <form className="table-create-post" onSubmit={submit}>
      <div className="table-dialog-author">
        <UserAvatar name={user.name} stage={user.stage} />
        <div><b>{user.name}</b><p>{STAGES[user.stage]?.label}</p></div>
      </div>
      <fieldset disabled={working} className="table-categories">
        <legend>Post category</legend>
        {['question', 'prayer', 'praise', 'wisdom'].filter(value => value !== 'question' || available).map(value =>
          <label key={value}><input type="radio" name="category" checked={kind === value} onChange={() => setKind(value)} />
            <span><Icon name={KINDS[value].icon} />{KINDS[value].label}</span></label>
        )}
      </fieldset>
      <textarea aria-label="Post text" autoFocus value={draft} readOnly={working} onChange={event => setDraft(event.target.value)}
        placeholder="What's on your heart?" />
      {problem && <p className="conversation-error" role="alert">Could not post. Your draft is still here. Try again.</p>}
      <button className="btn btn-primary" disabled={working || !draft.trim()} type="submit">{working ? 'Posting…' : 'Post'}</button>
    </form>
  </TableDialog>;
}

function InlineThread({ thread, noun, nextPage, render }) {
  const [visible, setVisible] = useState(INITIAL_REPLIES);
  const [dismissed, setDismissed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const pinned = thread.latestReply !== dismissed ? thread.latestReply : null;
  const shown = thread.replies.filter((reply, index) => index < visible || reply.id === pinned);
  const remaining = Math.max(0, thread.replyCount - shown.length);
  const plural = noun === 'reply' ? 'replies' : 'comments';
  const more = async () => {
    if (pending.current) return;
    const end = visible + REPLY_PAGE_SIZE;
    setFailed(false);
    if (thread.replies.length < Math.min(end, thread.replyCount)) {
      pending.current = true;
      setLoading(true);
      const ok = await nextPage();
      pending.current = false;
      setLoading(false);
      if (!ok) { setFailed(true); return; }
    }
    setVisible(end);
  };
  return <>
    {shown.map(render)}
    {(remaining > 0 || shown.length > INITIAL_REPLIES) && <div className="table-thread-controls">
      {remaining > 0 && <button type="button" className="conversation-text" disabled={loading} onClick={more}>
        {loading ? 'Loading…' : `View ${remaining} more ${remaining === 1 ? noun : plural}`}
      </button>}
      {shown.length > INITIAL_REPLIES && <button type="button" className="conversation-text"
        onClick={() => { setVisible(INITIAL_REPLIES); setDismissed(thread.latestReply); }}>Hide additional {noun === 'reply' ? 'replies' : 'comments'}</button>}
      {failed && <p className="conversation-error" role="alert">Could not load more. Try again.</p>}
    </div>}
  </>;
}

function TablePostCard({ post, user, h, isPro, nested, eligible, active, activate, openPlans, onNav, retain }) {
  const [hasDraftSpace, setHasDraftSpace] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [reply, setReply] = useState(null);
  const [readingComments, setReadingComments] = useState(false);
  const [restricted, setRestricted] = useState(false);
  const [revealId, setRevealId] = useState(null);
  const list = useRef(null);
  const card = useRef(null);
  const wordPath = post.daily_word_id ? '/word?reading=' + encodeURIComponent(post.daily_word_id) : null;
  const wordLink = wordPath ? { href: wordPath, onClick: event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNav('word', { wordId: post.daily_word_id });
  } } : null;
  const localHandlers = {
    ...h,
    react: (...args) => isPro ? h.react(...args) : setRestricted(true),
    replyReact: (...args) => isPro ? h.replyReact(...args) : setRestricted(true),
  };
  const openComposer = (target = null) => {
    if (!isPro) { setRestricted(true); return; }
    retain(post);
    setHasDraftSpace(true);
    setReply(target);
    setFocusToken(token => token + 1);
    activate(post.id);
  };
  const onComments = () => {
    setReadingComments(true);
    if (isPro) openComposer();
    else if (!wordLink && !post.replyCount) setRestricted(true);
    else if (list.current) {
      list.current.focus({ preventScroll: true });
      list.current.scrollIntoView({ block: 'nearest' });
    }
  };
  useEffect(() => {
    if (focusToken && active) card.current?.querySelector('.conversation-composer textarea')?.scrollIntoView({ block: 'nearest' });
  }, [focusToken, active]);
  useEffect(() => {
    if (!revealId) return;
    const item = document.getElementById('comment-' + revealId);
    if (!item || !list.current?.contains(item)) return;
    const bounds = list.current.getBoundingClientRect();
    const row = item.getBoundingClientRect();
    if (row.bottom > bounds.bottom || row.top < bounds.top) list.current.scrollTop += row.top - bounds.top;
    setRevealId(null);
  }, [revealId, post.replies]);

  return <article className="table-post" ref={card} aria-label={`Post by ${post.name || 'Anonymous'}`}>
    <CommentItem item={post} user={user} h={localHandlers} topPost categoryLink={wordLink} actions={
      <button className="conversation-reaction table-comment-bubble" type="button" title="Comments"
        aria-label={post.replyCount ? `Comments, ${post.replyCount}` : 'Comments'}
        aria-expanded={readingComments || active || post.replyCount > 0}
        aria-controls={`table-thread-${post.id}`} onClick={onComments}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8 8 0 0 1-3.8-.9L3 21l1.9-5.7a8 8 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3 8.5 8.5 0 0 1 21 11.5Z" />
        </svg>
        {post.replyCount > 0 && <span aria-hidden="true">{post.replyCount}</span>}
      </button>
    } />
    <div id={`table-thread-${post.id}`}>
      {post.replyCount > 0 && <div className="table-inline-comments" role="region" aria-label="Comments on this post" tabIndex={0} ref={list}>
        <InlineThread thread={post} noun="comment" nextPage={() => h.moreReplies(post)} render={comment => (
          <div className="table-comment-thread" key={comment.id}>
            <CommentItem item={comment} parentId={post.id} user={user} h={localHandlers}
              onReplyTo={nested ? (_, name) => openComposer({ id: post.id, commentId: comment.id, name }) : undefined} />
            {comment.replyCount > 0 && <div className="table-nested-replies">
              <InlineThread thread={comment} noun="reply" nextPage={() => h.moreReplies(post, comment)} render={child =>
                <CommentItem key={child.id} item={child} parentId={post.id} user={user} h={localHandlers}
                  onReplyTo={(_, name) => openComposer({ id: post.id, commentId: comment.id, name })} />
              } />
            </div>}
          </div>
        )} />
      </div>}
      {!isPro && wordLink && (readingComments || restricted) && <a className="conversation-text table-daily-link" {...wordLink}>Continue on Daily Word</a>}
      {!isPro && restricted && !wordLink && <MembershipInvitation eligible={eligible} open={openPlans} contextual />}
      {isPro && hasDraftSpace && <CommentComposer user={user} table active={active} focusToken={focusToken} reply={reply}
        setReply={setReply} submit={(body, parent, commentId) => h.reply(post.id, body, commentId)}
        reveal={setRevealId} />}
    </div>
  </article>;
}

function CommunityFeed({ user, isPro, feed, filter, onFilter, h, onNav }) {
  const [active, setActive] = useState(null);
  const [plans, setPlans] = useState(false);
  const [draft, setDraft] = useState(null);
  const [reveal, setReveal] = useState(null);
  const eligible = !user.subscription_status;
  const openPlans = () => setPlans(true);
  useEffect(() => {
    if (!reveal) return;
    const element = document.getElementById('comment-' + reveal);
    if (element) element.scrollIntoView({ block: 'nearest' });
    if (feed.status === 'ready') setReveal(null);
  }, [reveal, feed.items, feed.status]);

  return <>
    <Filters value={filter} onChange={onFilter} />
    {isPro ? <PostComposer user={user} available={feed.nested} open={setDraft} />
      : <MembershipInvitation eligible={eligible} open={openPlans} />}
    <section className="table-feed-list" aria-label="The Table posts">
      {feed.status === 'loading' && [0, 1, 2].map(index => <div key={index} className="table-post conversation-skeleton" role={index === 0 ? 'status' : undefined}>
        {index === 0 && <span className="sr-only">Loading posts…</span>}<i /><i />
      </div>)}
      {feed.status === 'error' && <div className="table-post" role="alert">Could not load The Table. <button type="button" className="conversation-text" onClick={feed.retry}>Try again</button></div>}
      {/* Keep cards mounted while changing the filter to retain each unsent draft. */}
      <TableFeedCards feed={feed} render={(post, retain) => (
        <TablePostCard post={post} user={user} h={h} active={active === post.id} activate={setActive} nested={feed.nested}
          isPro={isPro} eligible={eligible} openPlans={openPlans} onNav={onNav} retain={retain} />
      )} />
      {feed.status === 'ready' && feed.items.length === 0 && <div className="table-post table-empty">
        {filter === 'all' ? <>
          <h2>Every conversation starts somewhere.</h2>
          {isPro && <button className="btn btn-primary" type="button" onClick={() => setDraft('prayer')}>Create a post</button>}
        </> : <><p>No posts in this season yet.</p><button className="conversation-text" type="button" onClick={() => onFilter('all')}>All posts</button></>}
      </div>}
      {feed.hasMore && <button className="conversation-text table-load-posts" type="button" disabled={feed.loadingMore} onClick={feed.more}>
        {feed.loadingMore ? 'Loading…' : feed.moreError ? 'Try loading more again' : 'Load more posts'}
      </button>}
    </section>
    {plans && <TablePlanDialog eligible={eligible} onChoose={h.subscribe} onClose={() => setPlans(false)} />}
    {draft && <CreatePostModal user={user} available={feed.nested} category={draft} onSubmit={h.post} onClose={() => setDraft(null)} reveal={setReveal} />}
  </>;
}

function TableFeedCards({ feed, render }) {
  const [draftPosts, setDraftPosts] = useState([]);
  const pinDraft = post => setDraftPosts(items => items.some(row => row.id === post.id) ? items : [...items, post]);
  const list = [...feed.items, ...draftPosts.filter(post => !feed.items.some(row => row.id === post.id))];
  return list.map(post => (
    <div key={post.id} hidden={!feed.items.some(row => row.id === post.id)}>
      {render(post, pinDraft)}
    </div>
  ));
}
