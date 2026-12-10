/* app.jsx — root routing + Supabase/Stripe handlers + Sunlight screens */

const { useCallback: useAppCallback } = React;

const DEFAULT_TWEAKS = /*EDITMODE-BEGIN*/{
  "startScreen": "landing"
}/*EDITMODE-END*/;

const MEMBER_ROUTES = ['dashboard', 'table', 'word', 'journal', 'library', 'checklist'];
const GUARDED_ROUTES = [...MEMBER_ROUTES, 'onboarding'];

const SCREEN_PATHS = {
  landing: '/',
  signup: '/signup',
  login: '/login',
  forgot: '/forgot',
  onboarding: '/onboarding',
  dashboard: '/dashboard',
  table: '/dashboard',
  word: '/word',
  journal: '/journal',
  library: '/library',
  checklist: '/checklist',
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
  '/journal': 'journal',
  '/library': 'library',
  '/checklist': 'checklist',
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

function scrollToPricing() {
  setTimeout(() => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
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
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

function tweaksEnabled() {
  try {
    return new URLSearchParams(window.location.search).get('tweaks') === '1';
  } catch (e) {
    return false;
  }
}

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function App() {
  const [tweaks, setTweak] = useTweaks(DEFAULT_TWEAKS);
  const [screen, setScreen] = useState(getInitialScreen);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [posts, setPosts] = useState([]);
  const [postsStatus, setPostsStatus] = useState('idle');
  const [saved, setSaved] = useState([]);
  const [savedWordDetails, setSavedWordDetails] = useState([]);
  const [entries, setEntries] = useState([]);
  const [journalDrafts, setJournalDrafts] = useState([]);
  const [libraryOwner, setLibraryOwner] = useState(null);
  const [libraryStatus, setLibraryStatus] = useState('idle');
  const [journalContext, setJournalContext] = useState(null);
  const [seatOpen, setSeatOpen] = useState(false);
  const [cloudLibrary, setCloudLibrary] = useState(false);
  const [toast, setToast] = useState(null);
  const showTweaks = tweaksEnabled();
  const libraryGeneration = React.useRef(0);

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
    if (!profile?.id) return;
    const generation = quiet ? libraryGeneration.current : ++libraryGeneration.current;
    if (!quiet) setLibraryStatus('loading');
    const migrated = await migrateLocalLibraryToCloud(profile).catch(() => ({ drafts: readLocalJournalBackup(profile) }));
    if (generation !== libraryGeneration.current) return;
    const [cloudSaved, cloudEntries] = await Promise.all([
      dbFetchSavedWords(profile.id),
      dbFetchJournalEntries(profile.id),
    ]);
    if (generation !== libraryGeneration.current) return;

    if (cloudSaved) {
      setSavedWordDetails(cloudSaved);
      setSaved(cloudSaved.map(savedWordKey));
      setCloudLibrary(true);
    } else if (!quiet) {
      setSaved(loadJson(storageKey(profile, 'saved'), []));
      setSavedWordDetails(loadJson(storageKey(profile, 'saved-word-details'), []));
      setCloudLibrary(false);
    }

    const localBackup = migrated?.drafts || readLocalJournalBackup(profile);
    if (cloudEntries) {
      const merged = mergeJournalLists(cloudEntries, localBackup);
      setEntries(merged.entries);
      setJournalDrafts(merged.drafts);
      // Keep the original backup key intact; only refresh a mirror of confirmed cloud rows.
      saveJson(storageKey(profile, 'entries-confirmed'), merged.entries);
    } else if (!quiet) {
      setEntries([]);
      setJournalDrafts(localBackup);
    }
    setLibraryOwner(profile.id);
    if (cloudEntries || cloudSaved) setLibraryStatus('ready');
    else if (!quiet) setLibraryStatus('error');
  };

  useEffect(() => {
    if (!user) {
      libraryGeneration.current += 1;
      setSaved([]);
      setSavedWordDetails([]);
      setEntries([]);
      setJournalDrafts([]);
      setLibraryOwner(null);
      setLibraryStatus('idle');
      setCloudLibrary(false);
      setJournalContext(null);
      return;
    }
    let active = true;
    (async () => {
      if (!active) return;
      await hydrateLibrary(user);
    })();
    return () => { active = false; };
  }, [user?.id]);

  const reloadPosts = async (uid, { quiet = false } = {}) => {
    if (!uid) {
      setPosts([]);
      setPostsStatus('idle');
      return;
    }
    if (!quiet) setPostsStatus((status) => (status === 'ready' ? 'refreshing' : 'loading'));
    const data = await dbFetchPosts(uid);
    if (data) {
      setPosts(data);
      setPostsStatus('ready');
      return;
    }
    setPostsStatus((status) => (status === 'ready' || status === 'refreshing' ? 'ready' : 'error'));
  };

  useEffect(() => {
    if (!isSupabaseConfigured() || !sb) { setAuthReady(true); return; }
    let active = true;
    let authRequest = 0;
    let checkoutResult = null;

    (async () => {
      try {
        if (isOAuthCallbackUrl()) {
          const params = new URLSearchParams(window.location.search);
          const oauthResult = await handleOAuthCallback();
          if (oauthResult && active) {
            const { profile, hasStage } = oauthResult;
            if (profile) setUser(profile);
            await reloadPosts(profile?.id || null);
            const nextScreen = params.get('screen') || (hasStage ? 'word' : 'onboarding');
            setScreen(nextScreen);
            setTweak('startScreen', nextScreen);
            clearOAuthUrlParams();
            return;
          }
        }

        const profile = await loadCurrentProfile();
        if (!active) return;
        if (profile) setUser(profile);
        await reloadPosts(profile?.id || null);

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
        // The Stripe webhook flips is_premium a few seconds after checkout. Poll for it.
        setToast('Finishing your trial setup…');
        for (let i = 0; i < 12 && active; i++) {
          const p = await loadCurrentProfile().catch(() => null);
          if (p?.is_premium) {
            if (active) {
              setUser(p);
              setToast('Welcome to the Table. Your 7-day free trial has started.');
            }
            return;
          }
          await wait(1500);
        }
        if (active) setToast('Your payment is still processing. Refresh in a minute.');
      }
    })();

    // Keep work out of this callback's call stack (Supabase deadlocks if it awaits auth calls inline).
    const { data: authSub } = sb.auth.onAuthStateChange((evt, session) => {
      if (!active) return;
      // Token refresh should not clear feeds or flash empty member screens.
      if (evt === 'TOKEN_REFRESHED') return;
      const request = ++authRequest;
      setTimeout(async () => {
        if (!active || request !== authRequest) return;
        if (session?.user) {
          try {
            const p = await loadCurrentProfile();
            if (p?.id === session.user.id && active && request === authRequest) {
              setUser(p);
              if (evt === 'SIGNED_IN' || evt === 'USER_UPDATED' || evt === 'INITIAL_SESSION') {
                await reloadPosts(p.id, { quiet: evt !== 'SIGNED_IN' });
              }
            }
          } catch (error) {
            console.error('[auth] refresh profile', error);
          }
        } else {
          setUser(null);
          setPosts([]);
          setPostsStatus('idle');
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
      reloadPosts(user.id, { quiet: true });
      hydrateLibrary(user, { quiet: true });
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user?.id]);

  const navigate = useAppCallback((to, opts = {}) => {
    let target = to;
    if (to === 'signout') {
      setUser(null);
      setPosts([]);
      if (isSupabaseConfigured()) signOutUser();
      target = 'landing';
    }
    if (opts.word) setJournalContext({ word: opts.word });
    else if (target !== 'journal') setJournalContext(null);
    const next = target === 'table' ? 'dashboard' : target;
    setScreen(next);
    setTweak('startScreen', next);

    const path = pathFromScreen(next);
    const hash = opts.hash || (next === 'landing' && window.location.hash === '#pricing' ? '#pricing' : '');
    const url = path + hash;
    if (opts.replace) {
      window.history.replaceState({ screen: next }, '', url);
    } else {
      window.history.pushState({ screen: next }, '', url);
    }

    if (next === 'landing' && (hash === '#pricing' || window.location.hash === '#pricing')) {
      scrollToPricing();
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
    if (!user && GUARDED_ROUTES.includes(screen)) navigate('login', { replace: true });
    if (user && !user.stage && MEMBER_ROUTES.includes(screen)) navigate('onboarding', { replace: true });
  }, [authReady, user, screen, navigate]);

  useEffect(() => {
    const onPop = () => {
      const next = screenFromPathname(window.location.pathname) || 'landing';
      setScreen(next);
      setTweak('startScreen', next);
      if (window.location.hash === '#pricing' && next === 'landing') scrollToPricing();
      if (next === 'dashboard' && window.cdddScrollToWall) {
        window.cdddScrollToWall = false;
        scrollToTableFeed();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setTweak]);

  useEffect(() => {
    if (window.location.hash !== '#pricing') return;
    const pathScreen = screenFromPathname(window.location.pathname);
    if (pathScreen && pathScreen !== 'landing') {
      window.location.href = '/#pricing';
      return;
    }
    if (screen === 'landing') scrollToPricing();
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
    if (profile) setUser(profile);
    navigate('onboarding');
  };

  const handleLogin = async (info) => {
    if (!isSupabaseConfigured()) throw new Error('Sign-in is unavailable right now. Please try again soon.');
    await signInUser({ email: info.email, password: info.password });
    const profile = await loadCurrentProfile();
    if (!profile) throw new Error('Could not load your profile. Try again.');
    setUser(profile);
    await reloadPosts(profile.id);
    navigate(profile.stage ? 'word' : 'onboarding');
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
    await reloadPosts(profile.id);
    navigate('word');
  };

  const requirePro = () => {
    if (isPro) return true;
    setSeatOpen(true);
    return false;
  };

  const applyPostReaction = (postId, kind) => {
    const target = posts.find(p => p.id === postId);
    const prevReaction = target ? target.userReaction : null;
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      const next = { ...p, reactions: { ...p.reactions } };
      if (p.userReaction === kind) {
        next.reactions[kind] = Math.max(0, p.reactions[kind] - 1);
        next.userReaction = null;
      } else {
        if (p.userReaction) {
          next.reactions[p.userReaction] = Math.max(0, p.reactions[p.userReaction] - 1);
        }
        next.reactions[kind] = (p.reactions[kind] || 0) + 1;
        next.userReaction = kind;
      }
      return next;
    }));
    dbToggleReaction({ postId, userId: user.id, kind, current: prevReaction }).catch(console.error);
  };

  // The Table: reactions stay Pro-only (read-only for free).
  const handleReact = (postId, kind) => {
    if (!requirePro()) return;
    applyPostReaction(postId, kind);
  };

  // Daily Word page: free may react on linked Daily Word posts.
  const handleWordReact = (postId, kind) => {
    const target = posts.find(p => p.id === postId);
    if (!isPro && !isDailyWordPost(target)) {
      requirePro();
      return;
    }
    applyPostReaction(postId, kind);
  };

  const handleSubmitPost = ({ body, category, stage, dailyWordId = null }) => {
    // Free members may only create Daily Word comments (top-level, with daily_word_id).
    const isWordComment = category === 'word' && !!dailyWordId;
    if (!isWordComment && !requirePro()) return;
    const tempId = 'me-' + Date.now();
    const newPost = {
      id: tempId,
      user_id: user.id,
      name: user.name || 'You',
      location: user.city || 'here',
      time: 'just now',
      stage: stage || user.stage,
      category,
      daily_word_id: dailyWordId,
      body,
      reactions: { praying: 0, with_you: 0, amen: 0 },
      userReaction: null,
      replies: [],
    };
    setPosts(prev => [newPost, ...prev]);
    dbCreatePost({
      userId: user.id, name: user.name, location: user.city,
      stage: stage || user.stage, category, body, dailyWordId,
    })
      .then(savedPost => {
        if (savedPost && savedPost.id) {
          setPosts(prev => prev.map(p => (p.id === tempId ? savedPost : p)));
          setToast(isWordComment ? 'Comment shared' : 'Shared with the Table');
        } else {
          setPosts(prev => prev.filter(p => p.id !== tempId));
          setToast(savedPost?.error?.message || 'Could not share that. Please try again.');
        }
      })
      .catch(err => {
        console.error(err);
        setPosts(prev => prev.filter(p => p.id !== tempId));
        setToast('Could not share that. Please try again.');
      });
  };

  const handleWordComment = ({ word, body }) => {
    handleSubmitPost({
      body,
      category: 'word',
      stage: user.stage,
      dailyWordId: word.id,
    });
  };

  const sendReply = (postId, body) => {
    const tempId = 'r-' + Date.now();
    const newReply = {
      id: tempId,
      user_id: user.id,
      name: user.name || 'You',
      location: user.city || 'here',
      stage: user.stage || 'seeking',
      time: 'just now',
      body,
      reactions: { praying: 0, with_you: 0, amen: 0 },
      userReaction: null,
    };
    const dropTemp = () => setPosts(prev => prev.map(p =>
      p.id === postId ? { ...p, replies: (p.replies || []).filter(r => r.id !== tempId) } : p
    ));
    setPosts(prev => prev.map(p =>
      p.id === postId ? { ...p, replies: [...(p.replies || []), newReply] } : p
    ));
    dbCreateReply({
      postId, userId: user.id, name: user.name, location: user.city,
      stage: user.stage, body,
    })
      .then(savedReply => {
        if (savedReply) {
          setPosts(prev => prev.map(p =>
            p.id === postId
              ? { ...p, replies: (p.replies || []).map(r => (r.id === tempId ? savedReply : r)) }
              : p
          ));
        } else {
          dropTemp();
          setToast('Could not send that reply. Please try again.');
        }
      })
      .catch(err => {
        console.error(err);
        dropTemp();
        setToast('Could not send that reply. Please try again.');
      });
  };

  // The Table: replies are Pro-only.
  const handleReply = (postId, body) => {
    if (!requirePro()) return;
    sendReply(postId, body);
  };

  // Daily Word page: free may reply on linked Daily Word posts.
  const handleWordReply = (postId, body) => {
    const parent = posts.find((p) => p.id === postId);
    if (!isPro && !isDailyWordPost(parent)) {
      requirePro();
      return;
    }
    sendReply(postId, body);
  };

  const applyReplyReaction = (postId, replyId, kind) => {
    const targetPost = posts.find(p => p.id === postId);
    const targetReply = targetPost && (targetPost.replies || []).find(r => r.id === replyId);
    const prevReaction = targetReply ? targetReply.userReaction : null;
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      const replies = (p.replies || []).map(r => {
        if (r.id !== replyId) return r;
        const next = { ...r, reactions: { ...r.reactions } };
        if (r.userReaction === kind) {
          next.reactions[kind] = Math.max(0, r.reactions[kind] - 1);
          next.userReaction = null;
        } else {
          if (r.userReaction) {
            next.reactions[r.userReaction] = Math.max(0, r.reactions[r.userReaction] - 1);
          }
          next.reactions[kind] = (r.reactions[kind] || 0) + 1;
          next.userReaction = kind;
        }
        return next;
      });
      return { ...p, replies };
    }));
    dbToggleReplyReaction({ replyId, userId: user.id, kind, current: prevReaction }).catch(console.error);
  };

  const handleReplyReact = (postId, replyId, kind) => {
    if (!requirePro()) return;
    applyReplyReaction(postId, replyId, kind);
  };

  const handleWordReplyReact = (postId, replyId, kind) => {
    const parent = posts.find(p => p.id === postId);
    if (!isPro && !isDailyWordPost(parent)) {
      requirePro();
      return;
    }
    applyReplyReaction(postId, replyId, kind);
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
    setPosts(prev => prev.filter(p => p.id !== postId));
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
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      return {
        ...p,
        replies: (p.replies || []).map(r => (r.id === replyId ? { ...r, body: res.body } : r)),
      };
    }));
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
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      return { ...p, replies: (p.replies || []).filter(r => r.id !== replyId) };
    }));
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

  const onSaveWord = async (w) => {
    if (!user || libraryOwner !== user.id) return;
    const key = savedWordKey(w);
    const has = saved.includes(key);
    const remainingDetails = savedWordDetails.filter(word => savedWordKey(word) !== key);
    const nextDetails = has ? remainingDetails : [...remainingDetails, w];
    const next = has ? saved.filter(x => x !== key) : [...saved, key];
    setSavedWordDetails(nextDetails);
    setSaved(next);
    saveJson(storageKey(user, 'saved-word-details'), nextDetails);
    saveJson(storageKey(user, 'saved'), next);
    if (cloudLibrary && w.id) {
      const res = await dbToggleSavedWord({ userId: user.id, word: w, saved: has });
      if (!res.ok) setToast('Saved on this device. Cloud sync is not available yet.');
      else setToast(has ? 'Removed from your library' : 'Saved to your library');
      return;
    }
    setToast(has ? 'Removed from your library' : 'Saved to your library');
  };

  const onShareWord = async () => {
    const message = await shareDailyWord();
    if (message) setToast(message);
  };

  const persistJournalBackup = (nextDrafts, nextEntries = entries) => {
    if (!user) return;
    // Preserve recoverable drafts separately from confirmed cloud rows.
    saveJson(storageKey(user, 'entries'), nextDrafts);
    saveJson(storageKey(user, 'entries-confirmed'), nextEntries.filter((entry) => isUuid(entry.id)));
  };

  const onSaveEntry = async (payload) => {
    if (!user) return { ok: false, error: { message: 'Sign in to save your journal.' } };
    if (libraryOwner !== user.id || libraryStatus === 'loading') {
      return { ok: false, error: { message: 'Your journal is still loading. Try again in a moment.' } };
    }
    const ownerId = user.id;
    const res = await dbSaveJournalEntry({
      userId: ownerId,
      promptText: payload.q,
      body: payload.text,
      dailyWordId: payload.daily_word_id || null,
      promptId: payload.prompt_id || null,
      source: payload.source || (payload.daily_word_id ? 'daily_word' : 'weekly'),
      entryDate: isIsoDate(payload.date) ? payload.date : utcDateString(),
      id: isUuid(payload.id) ? payload.id : null,
    });
    if (libraryGeneration.current && user?.id !== ownerId) {
      return { ok: false, error: { message: 'Your account changed before that save finished.' } };
    }
    if (!res.ok || !res.entry) {
      return {
        ok: false,
        error: res.error || { message: 'Could not save that entry. Your writing is still here.' },
      };
    }
    const nextEntries = [res.entry, ...entries.filter((row) => row.id !== res.entry.id && row.id !== payload.id)];
    const nextDrafts = journalDrafts.filter((draft) => (
      draft.id !== payload.id
      && !(draft.text === res.entry.text && draft.q === res.entry.q)
    ));
    setEntries(nextEntries);
    setJournalDrafts(nextDrafts);
    persistJournalBackup(nextDrafts, nextEntries);
    setToast('Saved to your journal');
    return { ok: true, entry: res.entry };
  };

  const onDeleteEntry = async (entry) => {
    if (!user || libraryOwner !== user.id || !entry?.id) {
      return { ok: false, error: { message: 'Could not delete that entry.' } };
    }
    if (!isUuid(entry.id)) {
      setJournalDrafts((drafts) => {
        const nextDrafts = drafts.filter((draft) => draft.id !== entry.id);
        persistJournalBackup(nextDrafts, entries);
        return nextDrafts;
      });
      return { ok: true };
    }
    const res = await dbDeleteJournalEntry({ userId: user.id, id: entry.id });
    if (!res.ok) return res;
    setEntries((current) => {
      const next = current.filter((row) => row.id !== entry.id);
      persistJournalBackup(journalDrafts, next);
      return next;
    });
    setToast('Entry removed');
    return { ok: true };
  };

  const onDismissDraft = (draftId) => {
    setJournalDrafts((drafts) => {
      const nextDrafts = drafts.filter((draft) => draft.id !== draftId);
      persistJournalBackup(nextDrafts, entries);
      return nextDrafts;
    });
  };

  const activeUser = user ? { ...user, stage: user.stage || 'seeking' } : null;
  const libraryReady = !!user && libraryOwner === user.id && libraryStatus !== 'loading';
  const memberHandlers = {
    subscribe: handleSubscribe,
    openSeat: () => setSeatOpen(true),
    react: handleReact,
    replyReact: handleReplyReact,
    reply: handleReply,
    post: handleSubmitPost,
    editPost: handleEditPost,
    deletePost: handleDeletePost,
    editReply: handleEditReply,
    deleteReply: handleDeleteReply,
  };

  let view;
  if (screen === 'landing') {
    view = <Landing onNav={navigate} posts={EXAMPLE_POSTS} />;
  } else if (screen === 'daily-word') {
    view = <DailyWordPage user={user} onNav={navigate} />;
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
  } else if (screen === 'onboarding') {
    view = <Onboarding stage={user.stage} onComplete={handleOnboardingComplete} onNav={navigate} />;
  } else if (MEMBER_ROUTES.includes(screen)) {
    const route = screen === 'dashboard' || screen === 'table' ? 'table' : screen;
    view = (
      <AppShell key={activeUser.id} user={activeUser} route={route} onNav={navigate}>
        {route === 'table' && (
          <TablePage
            user={activeUser}
            isPro={isPro}
            posts={posts}
            postsStatus={postsStatus}
            saved={libraryReady ? saved : []}
            libraryStatus={libraryStatus}
            onSave={onSaveWord}
            onShare={onShareWord}
            h={memberHandlers}
            onNav={navigate}
          />
        )}
        {route === 'word' && (
          <WordPage
            user={activeUser}
            isPro={isPro}
            posts={posts}
            postsStatus={postsStatus}
            saved={libraryReady ? saved : []}
            libraryStatus={libraryStatus}
            onSave={onSaveWord}
            onShare={onShareWord}
            onNav={navigate}
            onSubscribe={handleSubscribe}
            onComment={handleWordComment}
            onReact={handleWordReact}
            onReply={handleWordReply}
            onReplyReact={handleWordReplyReact}
            onEditPost={handleEditPost}
            onDeletePost={handleDeletePost}
            onEditReply={handleEditReply}
            onDeleteReply={handleDeleteReply}
          />
        )}
        {route === 'journal' && (
          <JournalPage
            user={activeUser}
            entries={libraryReady ? entries : []}
            drafts={libraryReady ? journalDrafts : []}
            libraryStatus={libraryStatus}
            journalContext={journalContext}
            onSaveEntry={onSaveEntry}
            onDeleteEntry={onDeleteEntry}
            onDismissDraft={onDismissDraft}
            onNav={navigate}
          />
        )}
        {route === 'library' && (
          <LibraryPage
            saved={libraryReady ? saved : []}
            savedWordDetails={libraryReady ? savedWordDetails : []}
            entries={libraryReady ? entries : []}
            libraryStatus={libraryStatus}
            onNav={navigate}
          />
        )}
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
