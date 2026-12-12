/* app.jsx — root routing + Supabase/Stripe handlers + Sunlight screens */

const { useCallback: useAppCallback } = React;

const DEFAULT_TWEAKS = /*EDITMODE-BEGIN*/{
  "startScreen": "landing"
}/*EDITMODE-END*/;

const MEMBER_ROUTES = ['dashboard', 'table', 'word', 'devotionalPreview', 'journal', 'journalHistory', 'library', 'checklist'];
const GUARDED_ROUTES = [...MEMBER_ROUTES, 'onboarding', 'admin'];
const SIGN_IN_RETURN_ROUTES = ['admin', 'devotionalPreview'];
const TRIAL_PLAN_ROUTES = ['signup', 'login', 'forgot', 'onboarding'];
const HOME_SECTION_HASHES = ['#pricing', '#what-you-get', '#feature-daily-word', '#feature-weekly-question', '#the-table', '#download-app'];

const SCREEN_PATHS = {
  landing: '/',
  signup: '/signup',
  login: '/login',
  forgot: '/forgot',
  onboarding: '/onboarding',
  dashboard: '/dashboard',
  table: '/dashboard',
  word: '/word',
  devotionalPreview: '/daily-word-preview',
  journal: '/library?tab=journal',
  journalHistory: '/library/history',
  library: '/library',
  checklist: '/checklist',
  admin: '/admin',
  'daily-word': '/daily-word',
  'our-story': '/our-story',
  'what-we-believe': '/what-we-believe',
  'the-gospel': '/the-gospel',
  privacy: '/privacy',
  terms: '/terms',
  'community-rules': '/community-rules',
};

const PATH_TO_SCREEN = {
  '/': 'landing',
  '/signup': 'signup',
  '/login': 'login',
  '/forgot': 'forgot',
  '/onboarding': 'onboarding',
  '/dashboard': 'dashboard',
  '/word': 'word',
  '/daily-word-preview': 'devotionalPreview',
  '/journal': 'journal',
  '/library/history': 'journalHistory',
  '/library': 'library',
  '/checklist': 'checklist',
  '/admin': 'admin',
  '/daily-word': 'daily-word',
  '/our-story': 'our-story',
  '/what-we-believe': 'what-we-believe',
  '/the-gospel': 'the-gospel',
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/community-rules': 'community-rules',
};

function screenFromPathname(pathname) {
  const path = (pathname || '/').replace(/\/$/, '') || '/';
  if (path === '/library' && new URLSearchParams(window.location.search).get('tab') === 'journal') return 'journal';
  return PATH_TO_SCREEN[path] || null;
}

function pathFromScreen(screen) {
  return SCREEN_PATHS[screen] || '/';
}

function getInitialScreen() {
  return screenFromPathname(window.location.pathname) || DEFAULT_TWEAKS.startScreen || 'landing';
}

function scrollToTableFeed() {
  setTimeout(() => {
    const el = document.getElementById('tbl-h') || document.querySelector('.tbl-feed');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 150);
}

function scrollToHomeSection(hash) {
  setTimeout(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(hash.slice(1))?.scrollIntoView({
      behavior: reduceMotion ? 'instant' : 'smooth',
      block: 'start',
      inline: 'start',
    });
  }, 120);
}

function storageKey(user, kind) {
  const id = user?.id || user?.email || user?.name || 'guest';
  return `cddd:${kind}:${id}`;
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (e) {
    return fallback;
  }
}

function saveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}

function tweaksEnabled() {
  try {
    return new URLSearchParams(window.location.search).get('tweaks') === '1';
  } catch (e) {
    return false;
  }
}

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function requestedReading() {
  const id = new URLSearchParams(window.location.search).get('reading');
  return isUuid(id) ? id : null;
}

function findConversationReply(post, id) {
  return post?.replies.find(row => row.id === id) || post?.replies.flatMap(row => row.replies || []).find(row => row.id === id);
}

function mapConversationReply(post, id, transform) {
  return { ...post, replies: post.replies.map(row => {
    if (row.id === id) return transform(row);
    if (row.replies?.some(child => child.id === id)) {
      return { ...row, replies: row.replies.map(child => child.id === id ? transform(child) : child) };
    }
    return row;
  }) };
}

function App() {
  const [tweaks, setTweak] = useTweaks(DEFAULT_TWEAKS);
  const [screen, setScreen] = useState(getInitialScreen);
  const [readingId, setReadingId] = useState(requestedReading);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [tableFilter, setTableFilter] = useState('all');
  const [savedWords, setSavedWords] = useState([]);
  const [deviceSaves, setDeviceSaves] = useState([]);
  const [journal, setJournal] = useState({ entries: [], drafts: [] });
  const journalRef = React.useRef(journal);
  const [libraryOwner, setLibraryOwner] = useState(null);
  const [libraryStatus, setLibraryStatus] = useState('idle');
  const [journalStatus, setJournalStatus] = useState('idle');
  const [journalContext, setJournalContext] = useState(() => window.history.state?.journalContext || null);
  const [seatOpen, setSeatOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const showTweaks = tweaksEnabled();
  const accountSession = React.useRef({ id: null, savedRevision: 0, journalRevision: 0 });
  const libraryRequest = React.useRef(0);

  const observeAccount = useAppCallback((id) => {
    if (accountSession.current.id === id) return;
    // A new object also distinguishes signing back in to the same account.
    accountSession.current = { id, savedRevision: 0, journalRevision: 0 };
    journalRef.current = { entries: [], drafts: [] };
    setJournal(journalRef.current);
    setSavedWords([]);
    setDeviceSaves([]);
    setLibraryOwner(null);
    setLibraryStatus('idle');
    setJournalStatus('idle');
  }, []);

  const setAccount = (profile) => {
    observeAccount(profile?.id || null);
    setUser(profile);
  };

  // Pro access comes only from the server (users.is_premium, written by the Stripe webhook).
  const isPro = !!user?.is_premium;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const urlScreen = screenFromPathname(window.location.pathname);
    if (urlScreen && urlScreen === screen) return;
    if (tweaks.startScreen && tweaks.startScreen !== screen) {
      setScreen(tweaks.startScreen);
    }
  }, [tweaks.startScreen]);

  const hydrateLibrary = async (profile, { quiet = false } = {}) => {
    const scope = accountSession.current;
    if (!profile?.id || scope.id !== profile.id) return;
    const request = ++libraryRequest.current;
    const isCurrent = () => accountSession.current === scope && libraryRequest.current === request;
    const { savedRevision, journalRevision } = scope;
    const canShowSaved = () => isCurrent() && !scope.savingWord && scope.savedRevision === savedRevision;
    const canShowJournal = () => isCurrent() && !scope.writingJournal && scope.journalRevision === journalRevision;
    if (!quiet) {
      setLibraryStatus('loading');
      setJournalStatus('loading');
    }
    const [cloudSaved, cloudEntries] = await Promise.all([
      dbFetchSavedWords(profile.id),
      dbFetchJournalEntries(profile.id, canShowJournal),
    ]);
    if (!isCurrent()) return;

    if (canShowJournal() && cloudEntries) {
      const next = mergeJournalLists(cloudEntries, readLocalJournalBackup(profile));
      journalRef.current = next;
      setJournal(next);
      saveJson(storageKey(profile, 'entries-confirmed'), next.entries);
      setJournalStatus('ready');
    } else if (canShowJournal() && !quiet) {
      journalRef.current = { entries: [], drafts: readLocalJournalBackup(profile) };
      setJournal(journalRef.current);
      setJournalStatus('error');
    }
    setLibraryOwner(scope);

    if (canShowSaved() && cloudSaved) {
      const synced = await migrateLocalSavedWords(profile, cloudSaved, canShowSaved);
      if (!canShowSaved()) return;
      setSavedWords(synced);
      setDeviceSaves(readLocalSavedWords(profile));
      setLibraryStatus('ready');
    } else if (canShowSaved() && !quiet) {
      setDeviceSaves(readLocalSavedWords(profile));
      setLibraryStatus('error');
    }
  };

  const currentAccount = accountSession.current;
  useEffect(() => {
    if (user) hydrateLibrary(user);
  }, [user?.id, currentAccount]);

  const devotionalPreview = screen === 'devotionalPreview';
  const onWordPage = (screen === 'word' || devotionalPreview) && !!currentAccount.id;
  const selectedReading = devotionalPreview ? DEVOTIONAL_PREVIEW.id : readingId;
  const currentWord = useDailyWord((onWordPage && !selectedReading) || screen === 'journal' && !!currentAccount.id);
  const linkedWord = useLinkedDailyWord(onWordPage ? selectedReading : null);
  const wordState = selectedReading ? linkedWord : currentWord;
  const onTable = screen === 'dashboard' || screen === 'table';
  const feedKind = onTable ? 'table' : onWordPage && wordState.word?.id ? 'word' : null;
  const community = useCommunityFeed(currentAccount, feedKind, onWordPage ? wordState.word?.id : null, onTable ? tableFilter : 'all');
  const posts = community.items;
  const setPosts = (transform, countChange = 0) => community.update(current => ({
    ...current, total: Math.max(0, current.total + countChange), items: transform(current.items),
  }));

  useEffect(() => {
    if (!isSupabaseConfigured() || !sb) { setAuthReady(true); return; }
    let active = true;
    let authRequest = 0;
    let checkoutResult = null;

    (async () => {
      const startingScope = accountSession.current;
      try {
        if (isOAuthCallbackUrl()) {
          const params = new URLSearchParams(window.location.search);
          const oauthResult = await handleOAuthCallback();
          if (oauthResult && active && (accountSession.current === startingScope || accountSession.current.id === oauthResult.profile?.id)) {
            const { profile, hasStage } = oauthResult;
            if (profile) setAccount(profile);

            const nextScreen = params.get('screen') || (hasStage ? 'word' : 'onboarding');
            const plan = currentTrialPlan(params);
            if (plan && nextScreen === 'onboarding') {
              navigate('onboarding', { plan, replace: true });
              return;
            }
            setScreen(nextScreen);
            setTweak('startScreen', nextScreen);
            clearOAuthUrlParams();
            return;
          }
        }

        const profile = await loadCurrentProfile();
        if (!active || (accountSession.current !== startingScope && accountSession.current.id !== profile?.id)) return;
        if (profile) setAccount(profile);

        const params = new URLSearchParams(window.location.search);
        const checkout = params.get('checkout');
        if (checkout) {
          window.history.replaceState({}, '', window.location.pathname);
          if (profile) checkoutResult = checkout;
        }
      } catch (error) {
        console.error('[auth] load profile', error);
        if (active) setToast('Could not load your account. Try signing in again.');
      } finally {
        if (active) setAuthReady(true);
      }

      if (checkoutResult === 'cancel' && active) {
        setToast('Checkout canceled. You have not been charged.');
      }
      if (checkoutResult === 'success' && active) {
        const checkoutScope = accountSession.current;
        // The Stripe webhook flips is_premium a few seconds after checkout. Poll for it.
        setToast('Finishing your trial setup…');
        for (let i = 0; i < 12 && active && accountSession.current === checkoutScope; i++) {
          const p = await loadCurrentProfile().catch(() => null);
          if (p?.is_premium && p.id === checkoutScope.id && accountSession.current === checkoutScope) {
            if (active) {
              setUser(p);
              setToast('Welcome to the Table. Your 7-day free trial has started.');
            }
            return;
          }
          await wait(1500);
        }
        if (active && accountSession.current === checkoutScope) setToast('Your payment is still processing. Refresh in a minute.');
      }
    })();

    // Keep work out of this callback's call stack (Supabase deadlocks if it awaits auth calls inline).
    const { data: authSub } = sb.auth.onAuthStateChange((evt, session) => {
      if (!active) return;
      // Token refresh should not clear feeds or flash empty member screens.
      if (evt === 'TOKEN_REFRESHED') return;
      observeAccount(session?.user?.id || null);
      const request = ++authRequest;
      setTimeout(async () => {
        if (!active || request !== authRequest) return;
        if (session?.user) {
          try {
            const p = await loadCurrentProfile(session.user);
            if (p?.id === session.user.id && active && request === authRequest) {
              setUser(p);
            }
          } catch (error) {
            console.error('[auth] refresh profile', error);
          }
        } else {
          setUser(null);
        }
      }, 0);
    });

    const refreshAccount = async () => {
      try {
        const profile = await loadCurrentProfile();
        if (active && profile) setUser(current => current?.id === profile.id ? profile : current);
      } catch (error) {
        console.error('[auth] refresh profile', error);
      }
    };
    window.addEventListener('focus', refreshAccount);
    return () => {
      active = false;
      authSub?.subscription?.unsubscribe?.();
      window.removeEventListener('focus', refreshAccount);
    };
  }, []);

  // Quiet revalidate on return/focus so phone edits appear without empty flashes.
  useEffect(() => {
    if (!user?.id) return undefined;
    const onFocus = () => {
      hydrateLibrary(user, { quiet: true });
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user?.id]);

  const navigate = useAppCallback((to, opts = {}) => {
    let target = to;
    if (to === 'signout') {
      setAccount(null);
      if (isSupabaseConfigured()) signOutUser();
      target = 'landing';
    }
    const context = target === 'journal'
      ? opts.word ? { word: opts.word } : null
      : null;
    setJournalContext(context);
    const next = target === 'table' ? 'dashboard' : target;
    setScreen(next);
    setTweak('startScreen', next);

    const currentScreen = screenFromPathname(window.location.pathname);
    const carriedPlan = TRIAL_PLAN_ROUTES.includes(currentScreen) && TRIAL_PLAN_ROUTES.includes(next) ? currentTrialPlan() : null;
    const plan = opts.plan || carriedPlan;
    const linked = ['word', 'daily-word'].includes(next) && isUuid(opts.wordId) ? opts.wordId : null;
    setReadingId(linked);
    const returnTo = SIGN_IN_RETURN_ROUTES.includes(opts.returnTo) ? opts.returnTo : null;
    const path = pathFromScreen(next) + (linked ? '?reading=' + encodeURIComponent(linked) : plan ? '?plan=' + plan : returnTo ? '?next=' + returnTo : '');
    const hash = opts.hash ?? (next === 'landing' && window.location.hash === '#pricing' ? '#pricing' : '');
    const url = path + hash;
    if (opts.replace) {
      window.history.replaceState({ screen: next, journalContext: context }, '', url);
    } else {
      window.history.pushState({ screen: next, journalContext: context }, '', url);
    }

    if (next === 'landing' && HOME_SECTION_HASHES.includes(hash)) {
      scrollToHomeSection(hash);
    } else if (next === 'dashboard' && window.cdddScrollToWall) {
      window.cdddScrollToWall = false;
      scrollToTableFeed();
    } else if (next !== 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [setTweak]);

  useEffect(() => {
    window.cdddNavigate = navigate;
    window.cdddUser = user;
    window.cdddScreen = screen;
  }, [navigate, user, screen]);

  // Member screens need a signed-in member. Everyone else is sent to sign in.
  useEffect(() => {
    if (!authReady) return;
    if (!user && GUARDED_ROUTES.includes(screen)) navigate('login', { replace: true, returnTo: screen });
    if (user && !user.stage && MEMBER_ROUTES.includes(screen)) navigate('onboarding', { replace: true });
  }, [authReady, user, screen, navigate]);

  useEffect(() => {
    const onPop = (event) => {
      const next = screenFromPathname(window.location.pathname) || 'landing';
      setScreen(next);
      setReadingId(['word', 'daily-word'].includes(next) ? requestedReading() : null);
      setJournalContext(next === 'journal' ? event.state?.journalContext || null : null);
      setTweak('startScreen', next);
      if (next === 'landing' && HOME_SECTION_HASHES.includes(window.location.hash)) {
        scrollToHomeSection(window.location.hash);
      }
      if (next === 'dashboard' && window.cdddScrollToWall) {
        window.cdddScrollToWall = false;
        scrollToTableFeed();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setTweak]);

  useEffect(() => {
    const hash = window.location.hash;
    if (!HOME_SECTION_HASHES.includes(hash)) return;
    const pathScreen = screenFromPathname(window.location.pathname);
    if (hash === '#pricing' && pathScreen && pathScreen !== 'landing') {
      window.location.href = '/#pricing';
      return;
    }
    if (screen === 'landing') scrollToHomeSection(hash);
  }, [screen]);

  const handleSignup = async (info) => {
    if (!isSupabaseConfigured()) throw new Error('Sign-up is unavailable right now. Please try again soon.');
    const data = await signUpUser({
      email: info.email, password: info.password,
      name: info.name, city: info.city,
    });
    // Email confirmation required: no session yet
    if (!data?.session) {
      setToast('Check your email to confirm, then sign in.');
      navigate('login');
      return;
    }
    const profile = await loadCurrentProfile();
    if (profile) setAccount(profile);
    navigate('onboarding');
  };

  const handleLogin = async (info) => {
    if (!isSupabaseConfigured()) throw new Error('Sign-in is unavailable right now. Please try again soon.');
    await signInUser({ email: info.email, password: info.password });
    const profile = await loadCurrentProfile();
    if (!profile) throw new Error('Could not load your profile. Try again.');
    setAccount(profile);

    const returnTo = new URLSearchParams(window.location.search).get('next');
    if (SIGN_IN_RETURN_ROUTES.includes(returnTo)) {
      navigate(returnTo, { replace: true });
    } else if (profile.stage && currentTrialPlan()) {
      navigate('landing', { plan: currentTrialPlan(), hash: '#pricing' });
    } else {
      navigate(profile.stage ? 'word' : 'onboarding');
    }
  };

  const handleForgotPassword = async (email) => {
    if (!isSupabaseConfigured()) throw new Error('Password reset is unavailable right now.');
    await resetPassword(email);
  };

  const handleOnboardingComplete = async (stage) => {
    if (!isSupabaseConfigured()) throw new Error('Could not save your stage. Please try again soon.');
    const profile = await loadCurrentProfile();
    if (!profile) throw new Error('Sign in again to finish onboarding.');
    const row = await updateUserRow(profile.id, { stage });
    setUser({ ...profile, stage: row.stage });

    const plan = currentTrialPlan();
    if (plan) navigate('landing', { plan, hash: '#pricing' });
    else navigate('word');
  };

  const requirePro = () => {
    if (isPro) return true;
    setSeatOpen(true);
    return false;
  };

  const applyReaction = async (postId, kind, replyId = null) => {
    const scope = accountSession.current;
    const post = posts.find(item => item.id === postId);
    const target = replyId ? findConversationReply(post, replyId) : post;
    if (!scope.id || !target || !isUuid(target.id)) return;
    const pending = scope.reactionWrites ??= new Set();
    if (pending.has(target.id)) return;
    pending.add(target.id);
    const selected = target.userReaction !== kind;
    let ok = false;
    try {
      ok = await dbSetCommunityReaction({ postId, replyId, userId: scope.id, kind, selected });
    } catch (error) {
      console.error('[community] reaction', error);
    } finally {
      pending.delete(target.id);
    }
    if (accountSession.current !== scope) return;
    if (!ok) { setToast('Could not save your reaction. Please try again.'); return; }
    const react = item => {
      const reactions = { ...item.reactions };
      if (item.userReaction) reactions[item.userReaction] = Math.max(0, reactions[item.userReaction] - 1);
      if (selected) reactions[kind] = (reactions[kind] || 0) + 1;
      return { ...item, reactions, userReaction: selected ? kind : null };
    };
    setPosts(items => items.map(item => {
      if (item.id !== postId) return item;
      return replyId ? mapConversationReply(item, replyId, react) : react(item);
    }));
  };

  const handleSubmitPost = async ({ body, category, stage, dailyWordId = null }) => {
    const isWordComment = category === 'word' && !!dailyWordId;
    if (!isWordComment && !requirePro()) return null;
    const scope = accountSession.current;
    const savedPost = await dbCreatePost({
      userId: scope.id, name: user.name, location: user.city,
      stage: stage || user.stage, category, body, dailyWordId,
    });
    if (accountSession.current !== scope) return null;
    if (!savedPost?.id) {
      if (!isWordComment) setToast(savedPost?.error?.message || 'Could not share that. Please try again.');
      return null;
    }
    const belongs = isWordComment || tableFilter === 'all' || tableFilter === savedPost.stage || (tableFilter === 'word' && isDailyWordPost(savedPost));
    if (belongs) community.update(current => current.items.some(post => post.id === savedPost.id) ? current : {
      ...current, total: current.total + 1, items: [savedPost, ...current.items],
    });
    return savedPost;
  };

  const handleWordComment = body => {
    if (!wordState.word?.id) return null;
    return handleSubmitPost({ body, category: 'word', dailyWordId: wordState.word.id });
  };

  const sendReply = async (postId, body, parentId = null) => {
    const scope = accountSession.current;
    if (parentId && (!community.nested || feedKind !== 'table')) return null;
    const reply = await dbCreateReply({
      postId, parentId, userId: scope.id, name: user.name, location: user.city,
      stage: user.stage, body,
    });
    if (!reply || accountSession.current !== scope) return null;
    const append = (thread) => {
      if (thread.replies.some(row => row.id === reply.id)) return thread;
      return { ...thread, replies: [...thread.replies, { ...reply, replies: [], replyCount: 0, replyCursor: null }],
        replyCount: thread.replyCount + 1, latestReply: reply.id };
    };
    setPosts(items => items.map(post => {
      if (post.id !== postId) return post;
      return parentId ? mapConversationReply(post, parentId, append) : append(post);
    }));
    return reply;
  };

  const canEngage = postId => feedKind === 'word' && posts.some(post => post.id === postId && post.daily_word_id === wordState.word?.id)
    || requirePro();

  const moreReplies = async (post, comment = null) => {
    try {
      const cursor = (comment || post).replyCursor;
      const page = community.nested
        ? (await dbFetchTableConversations([post.id], comment?.id, cursor, REPLY_PAGE_SIZE))?.get(post.id)
        : await dbFetchReplies(currentAccount.id, post.id, cursor);
      if (!page || accountSession.current !== currentAccount) return false;
      const merge = (thread) => {
        const replies = [...new Map([...thread.replies, ...(page.replies || page.items)].map(reply => [reply.id, reply])).values()]
          .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
        return { ...thread, replies, replyCount: page.replyCount ?? thread.replyCount,
          replyCursor: page.replyCursor || page.cursor || thread.replyCursor };
      };
      setPosts(items => items.map(item => {
        if (item.id !== post.id) return item;
        return comment ? mapConversationReply(item, comment.id, merge) : merge(item);
      }));
      return true;
    } catch (error) {
      console.error('[community] replies', error);
      return false;
    }
  };

  const report = async (postId, replyId) => {
    const scope = accountSession.current;
    let ok = false;
    try { ok = await dbReportCommunityItem({ postId, replyId, userId: scope.id }); }
    catch (error) { console.error('[community] report', error); }
    if (accountSession.current === scope) setToast(ok ? 'Report submitted' : 'Could not send your report. Try again.');
  };

  const handleEditPost = async (postId, body) => {
    if (!user) return false;
    const res = await dbUpdatePost({ userId: user.id, id: postId, body });
    if (!res.ok) {
      setToast(res.error?.message || 'Could not update that post.');
      return false;
    }
    setPosts(prev => prev.map(p => (p.id === postId ? { ...p, body: res.body } : p)));
    setToast('Post updated');
    return true;
  };

  const handleDeletePost = async (postId) => {
    if (!user) return false;
    const res = await dbDeletePost({ userId: user.id, id: postId });
    if (!res.ok) {
      setToast(res.error?.message || 'Could not delete that post.');
      return false;
    }
    setPosts(prev => prev.filter(p => p.id !== postId), -1);
    setToast('Post removed');
    return true;
  };

  const handleEditReply = async (postId, replyId, body) => {
    if (!user) return false;
    const res = await dbUpdateReply({ userId: user.id, id: replyId, body });
    if (!res.ok) {
      setToast(res.error?.message || 'Could not update that reply.');
      return false;
    }
    setPosts(prev => prev.map(post => post.id === postId
      ? mapConversationReply(post, replyId, row => ({ ...row, body: res.body })) : post));
    setToast('Reply updated');
    return true;
  };

  const handleDeleteReply = async (postId, replyId) => {
    if (!user) return false;
    const res = await dbDeleteReply({ userId: user.id, id: replyId });
    if (!res.ok) {
      setToast(res.error?.message || 'Could not delete that reply.');
      return false;
    }
    const remove = thread => ({ ...thread, replies: thread.replies.filter(row => row.id !== replyId),
      replyCount: Math.max(0, thread.replyCount - 1) });
    const post = posts.find(item => item.id === postId);
    const parent = post?.replies.find(row => row.replies?.some(child => child.id === replyId));
    setPosts(items => items.map(item => {
      if (item.id !== postId) return item;
      return parent ? mapConversationReply(item, parent.id, remove) : remove(item);
    }));
    if (community.nested && !parent) {
      // Deleting a comment promotes its replies. Refresh this post's preview and count.
      try {
        const threads = await dbFetchTableConversations([postId]);
        const refreshed = threads?.get(postId);
        if (refreshed) setPosts(items => items.map(item => item.id === postId ? { ...item, ...refreshed } : item));
      } catch (error) { console.error('[community] refresh after delete', error); }
    }
    setToast('Reply removed');
    return true;
  };

  const handleBilling = async () => {
    const res = await openBillingPortal();
    if (!res.ok) setToast(res.message);
  };

  // Free members start the 7-day card trial. Pro members manage billing instead.
  const handleSubscribe = async (plan) => {
    if (!user) { navigate('signup'); return; }
    if (isPro) { await handleBilling(); return; }
    setToast('Opening secure checkout…');
    const res = await startCheckout(plan);
    if (!res.ok) setToast(res.message);
  };

  const handleHomepageTrial = (plan) => {
    if (!user) navigate('signup', { plan });
    else handleSubscribe(plan);
  };

  useEffect(() => {
    const onSubscribe = (e) => handleSubscribe(e.detail?.plan);
    const onBilling = () => handleBilling();
    window.addEventListener('cddd:subscribe', onSubscribe);
    window.addEventListener('cddd:billing', onBilling);
    return () => {
      window.removeEventListener('cddd:subscribe', onSubscribe);
      window.removeEventListener('cddd:billing', onBilling);
    };
  }, [user, isPro]);

  const libraryReady = !!user && libraryOwner === accountSession.current && libraryOwner?.id === user.id;
  const visibleDeviceSaves = deviceSaves.filter(local => !savedWords.some(word => word.id === local.id));
  const saved = [...savedWords, ...visibleDeviceSaves].map(savedWordKey);

  const onSaveWord = async (word) => {
    if (!libraryReady || libraryStatus === 'loading') return;
    const scope = accountSession.current;
    if (scope !== libraryOwner || scope.savingWord) return;
    const key = savedWordKey(word);
    if (!word.id) {
      if (visibleDeviceSaves.some(value => savedWordKey(value) === key)) {
        scope.savedRevision += 1;
        finishSavedWordImport(user, key);
        setDeviceSaves(readLocalSavedWords(user));
      }
      return;
    }
    scope.savingWord = true;
    scope.savedRevision += 1;
    const inCloud = savedWords.some(value => value.id === word.id);
    const onDevice = visibleDeviceSaves.some(value => value.id === word.id);
    try {
      const result = onDevice && !inCloud ? { ok: true } : await dbToggleSavedWord({
        userId: scope.id, word, saved: inCloud,
      });
      if (accountSession.current !== scope) return;
      if (result.ok) {
        finishSavedWordImport(user, key);
        setSavedWords(current => inCloud ? current.filter(value => value.id !== word.id) : onDevice ? current : [word, ...current]);
        setDeviceSaves(readLocalSavedWords(user));
        setToast(inCloud || onDevice ? 'Removed from your library' : 'Saved to your library');
      } else if (inCloud) {
        setToast('Could not remove this reading. Please try again.');
      } else {
        const pendingKey = storageKey(user, 'saved-word-pending');
        const pending = loadJson(pendingKey, []).filter(value => savedWordKey(value) !== key);
        if (saveJson(pendingKey, [...pending, word])) {
          setDeviceSaves(readLocalSavedWords(user));
          setToast('Saved on this device. Cloud sync is unavailable.');
        } else {
          setToast('Could not save this reading. Please try again.');
        }
      }
    } finally {
      scope.savingWord = false;
    }
  };

  const onShareWord = async () => {
    const message = await shareDailyWord(wordState.word?.id, wordState.word);
    if (message) setToast(message);
  };

  const updateJournal = (scope, profile, next) => {
    if (accountSession.current !== scope) return;
    journalRef.current = next;
    setJournal(next);
    saveJson(storageKey(profile, 'entries'), next.drafts);
    saveJson(storageKey(profile, 'entries-confirmed'), next.entries);
  };

  const onSaveEntry = async (payload) => {
    if (!libraryReady || journalStatus === 'loading') {
      return { ok: false, error: { message: 'Your journal is still loading. Try again in a moment.' } };
    }
    const scope = accountSession.current;
    if (scope !== libraryOwner || scope.writingJournal) return { ok: false, error: { message: 'A journal change is still saving.' } };
    const isCurrent = () => accountSession.current === scope;
    scope.writingJournal = true;
    scope.journalRevision += 1;
    try {
      const res = await dbSaveJournalEntry({
        userId: scope.id,
        isCurrent,
        promptText: payload.q,
        body: payload.text,
        dailyWordId: payload.daily_word_id || null,
        promptId: payload.prompt_id || null,
        source: payload.source || (payload.daily_word_id ? 'daily_word' : 'weekly'),
        entryDate: payload.date,
        id: payload.confirmed ? payload.id : null,
      });
      if (!isCurrent()) return { ok: false };
      if (!res.ok || !res.entry) return res;
      const current = journalRef.current;
      updateJournal(scope, user, {
        entries: payload.confirmed
          ? current.entries.map(row => row.id === res.entry.id ? res.entry : row)
          : [res.entry, ...current.entries],
        drafts: current.drafts.filter(draft => draft.id !== payload.id),
      });
      return res;
    } finally {
      scope.writingJournal = false;
    }
  };

  const onDeleteEntry = async (entry) => {
    if (!libraryReady || !entry?.confirmed) {
      return { ok: false, error: { message: 'Could not delete that entry.' } };
    }
    const scope = accountSession.current;
    if (scope !== libraryOwner || scope.writingJournal) return { ok: false, error: { message: 'A journal change is still saving.' } };
    const isCurrent = () => accountSession.current === scope;
    scope.writingJournal = true;
    scope.journalRevision += 1;
    try {
      const res = await dbDeleteJournalEntry({ userId: scope.id, id: entry.id, isCurrent });
      if (!isCurrent()) return { ok: false };
      if (!res.ok) return res;
      const current = journalRef.current;
      updateJournal(scope, user, { ...current, entries: current.entries.filter(row => row.id !== entry.id) });
      setToast('Entry removed');
      return res;
    } finally {
      scope.writingJournal = false;
    }
  };

  const onDismissDraft = (draftId) => {
    if (!libraryReady) return;
    const scope = accountSession.current;
    if (scope !== libraryOwner || scope.writingJournal) return;
    scope.journalRevision += 1;
    const current = journalRef.current;
    updateJournal(scope, user, { ...current, drafts: current.drafts.filter(draft => draft.id !== draftId) });
  };

  const activeUser = user && accountSession.current.id === user.id ? { ...user, stage: user.stage || 'seeking' } : null;
  const memberHandlers = {
    subscribe: handleSubscribe,
    openSeat: () => setSeatOpen(true),
    react: (postId, kind) => canEngage(postId) && applyReaction(postId, kind),
    replyReact: (postId, replyId, kind) => canEngage(postId) && applyReaction(postId, kind, replyId),
    reply: (postId, body, parentId) => canEngage(postId) ? sendReply(postId, body, parentId) : null,
    moreReplies,
    report,
    post: handleSubmitPost,
    editPost: handleEditPost,
    deletePost: handleDeletePost,
    editReply: handleEditReply,
    deleteReply: handleDeleteReply,
  };

  let view;
  if (screen === 'landing') {
    view = <Landing onNav={navigate} onStartTrial={handleHomepageTrial} activeMember={isPro} trialUsed={!!user?.subscription_status} authReady={authReady} />;
  } else if (screen === 'daily-word') {
    view = <DailyWordPage user={user} onNav={navigate} readingId={readingId} />;
  } else if (screen === 'our-story') {
    view = <OurStoryPage user={user} onNav={navigate} />;
  } else if (screen === 'what-we-believe') {
    view = <WhatWeBelievePage user={user} onNav={navigate} />;
  } else if (screen === 'the-gospel') {
    view = <TheGospelPage user={user} onNav={navigate} />;
  } else if (screen === 'privacy') {
    view = <PrivacyPage user={user} onNav={navigate} />;
  } else if (screen === 'terms') {
    view = <TermsPage user={user} onNav={navigate} />;
  } else if (screen === 'community-rules') {
    view = <CommunityRulesPage user={user} onNav={navigate} />;
  } else if (screen === 'signup') {
    view = <AuthPage key="signup" mode="signup" onComplete={handleSignup} onNav={navigate} />;
  } else if (screen === 'login') {
    view = <AuthPage key="login" mode="login" onComplete={handleLogin} onNav={navigate} />;
  } else if (screen === 'forgot') {
    view = <AuthPage key="forgot" mode="forgot" onComplete={() => {}} onForgotPassword={handleForgotPassword} onNav={navigate} />;
  } else if (!activeUser) {
    // Member screens while the session loads (or while redirecting to sign in).
    view = <div style={{ minHeight: '100vh' }} aria-busy="true" />;
  } else if (screen === 'admin') {
    view = <AdminStudio key={activeUser.id} userId={activeUser.id} onNav={navigate} />;
  } else if (screen === 'onboarding') {
    view = <Onboarding stage={user.stage} onComplete={handleOnboardingComplete} onNav={navigate} />;
  } else if (MEMBER_ROUTES.includes(screen)) {
    const route = screen === 'dashboard' || screen === 'table' ? 'table' : devotionalPreview ? 'word' : screen;
    view = (
      <AppShell key={activeUser.id} user={activeUser} route={route} onNav={navigate}>
        {route === 'table' && (
          <TablePage user={activeUser} isPro={isPro} feed={community} filter={tableFilter} onFilter={setTableFilter}
            h={memberHandlers} onNav={navigate} />
        )}
        {route === 'word' && (
          <WordPage user={activeUser} feed={community} wordState={wordState} devotionalPreview={devotionalPreview}
            saved={libraryReady ? saved : []} libraryStatus={libraryStatus}
            onSave={onSaveWord} onShare={onShareWord} onNav={navigate}
            h={{ ...memberHandlers, comment: wordState.word?.id ? handleWordComment : null }} />
        )}
        {(route === 'journal' || route === 'library') && (
          <LibraryPage
            tab={route}
            words={libraryReady ? savedWords : []}
            deviceSaves={libraryReady ? visibleDeviceSaves : []}
            libraryStatus={libraryReady ? libraryStatus : 'loading'}
            onNav={navigate}
            onSave={onSaveWord}
            onShare={async word => { const result = await shareDailyWord(word.id, word); if (result) setToast(result); }}
          >
            {route === 'journal' && (
              <JournalPage
                key={journalContext?.word?.id || (journalContext?.word ? savedWordKey(journalContext.word) : 'today')}
                user={activeUser}
                journalStatus={libraryReady ? journalStatus : 'loading'}
                journalContext={journalContext}
                onSaveEntry={onSaveEntry}
                wordState={currentWord}
              />
            )}
          </LibraryPage>
        )}
        {route === 'journalHistory' && <JournalHistory entries={libraryReady ? journal.entries : []}
          drafts={libraryReady ? journal.drafts : []} journalStatus={libraryReady ? journalStatus : 'loading'}
          onSaveEntry={onSaveEntry} onDeleteEntry={onDeleteEntry} onDismissDraft={onDismissDraft} onNav={navigate} />}
      </AppShell>
    );
  }

  return (
    <div>
      {view}
      <Toast msg={toast} />
      <SeatInvite
        open={seatOpen}
        onClose={() => setSeatOpen(false)}
        onSubscribe={handleSubscribe}
        trialUsed={!!user?.subscription_status}
      />
      {showTweaks && (
        <TweaksPanel title="Tweaks">
          <TweakSection label="Jump to screen" />
          <TweakRadio
            value={screen === 'table' ? 'dashboard' : screen}
            onChange={(v) => navigate(v)}
            options={[
              { value: 'landing', label: 'Landing' },
              { value: 'signup', label: 'Sign up' },
              { value: 'onboarding', label: 'Onboard' },
              { value: 'word', label: 'Daily Word' },
              { value: 'dashboard', label: 'The Table' },
              { value: 'checklist', label: "Do's & Don'ts" },
              { value: 'journal', label: 'Journal' },
              { value: 'library', label: 'Library' },
            ]}
          />
          {user && MEMBER_ROUTES.includes(screen) && (
            <>
              <TweakSection label="Your life stage" />
              <TweakRadio
                value={user.stage}
                onChange={(v) => setUser({ ...user, stage: v })}
                options={STAGE_ORDER.map(id => ({ value: id, label: STAGES[id].label }))}
              />
            </>
          )}
        </TweaksPanel>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
