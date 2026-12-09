/* auth.jsx — sign up / sign in / onboarding / forgot password */
function AuthPage({ mode, onComplete, onNav, onForgotPassword }) {
  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot';
  const [f, setF] = useState({ name: '', city: '', email: '', password: '' });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    if (!isForgot) isGoogleSignInEnabled().then(enabled => { if (active) setGoogleEnabled(enabled); });
    return () => { active = false; };
  }, [isForgot]);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const emailBad = tried && !/^\S+@\S+\.\S+$/.test(f.email);

  const submit = async e => {
    e.preventDefault();
    setTried(true);
    setError(null);
    setInfo(null);
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return;
    if (isForgot) {
      if (!onForgotPassword) return;
      setBusy(true);
      try {
        await onForgotPassword(f.email.trim());
        setInfo('If an account exists for that email, we sent a reset link.');
      } catch (err) {
        setError(typeof authErrorMessage === 'function' ? authErrorMessage(err) : (err.message || 'Could not send reset email.'));
      } finally {
        setBusy(false);
      }
      return;
    }
    if (isSignup && f.password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    setBusy(true);
    try {
      await onComplete({
        name: f.name.trim() || 'You',
        city: f.city.trim() || 'somewhere',
        email: f.email.trim(),
        password: f.password,
      });
    } catch (err) {
      setError(typeof authErrorMessage === 'function' ? authErrorMessage(err) : (err.message || 'Something went wrong.'));
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    if (typeof isSupabaseConfigured !== 'function' || !isSupabaseConfigured()) {
      setError('Sign-in is unavailable right now. Please try again soon.');
      return;
    }
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google auth error:', err);
      setError(typeof authErrorMessage === 'function' ? authErrorMessage(err) : 'Google sign-in failed. Try again.');
      setGoogleLoading(false);
    }
  };

  const title = isForgot ? 'Reset your password.' : isSignup ? 'Join the community.' : 'Sign in to the Table.';
  const lead = isForgot
    ? 'Enter your email and we will send a reset link.'
    : isSignup
      ? 'Free to join. No card needed. We never share more than your first name and city.'
      : 'Pick up right where you left off.';

  return (
    <div className="auth" data-screen-label={isForgot ? '02 Forgot password' : isSignup ? '02 Sign up' : '02 Sign in'}>
      <div className="auth-main">
        <div className="auth-top">
          <Brand onClick={() => onNav('landing')} />
          <button className="btn btn-text btn-sm" onClick={() => onNav('landing')}><Icon name="arrow-left" /> Back</button>
        </div>
        <form className="auth-form rise" onSubmit={submit} noValidate>
          <p className="mk-mark">{isForgot ? 'Account help' : isSignup ? 'New here' : 'Welcome back'}</p>
          <h1 className="display">{title}</h1>
          <p className="lead">{lead}</p>

          {!isForgot && googleEnabled && (
            <>
              <button type="button" className="btn btn-line btn-block" disabled={googleLoading || busy} onClick={handleGoogle} style={{ marginTop: 8 }}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
                  <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
                  <path fill="#FBBC05" d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"/>
                  <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z"/>
                </svg>
                {googleLoading ? 'Redirecting to Google…' : 'Continue with Google'}
              </button>
              <div className="auth-or" aria-hidden="true"><span>or continue with email</span></div>
            </>
          )}

          {error && <p className="hint" role="alert" style={{ color: 'var(--error)', margin: 0 }}>{error}</p>}
          {info && <p className="hint" role="status" style={{ color: 'var(--success)', margin: 0 }}>{info}</p>}

          {isSignup && <>
            <div className="field"><label htmlFor="a-name">First name</label><input id="a-name" className="input" value={f.name} onChange={set('name')} placeholder="Marcus" autoComplete="given-name" /></div>
            <div className="field"><label htmlFor="a-city">City</label><input id="a-city" className="input" value={f.city} onChange={set('city')} placeholder="Houston, TX" aria-describedby="a-city-h" /><span className="hint" id="a-city-h">Only your first name + city are ever shown publicly.</span></div>
          </>}
          <div className="field">
            <label htmlFor="a-email">Email</label>
            <input id="a-email" className="input" type="email" value={f.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={emailBad} aria-describedby={emailBad ? 'a-email-e' : undefined} />
            {emailBad && <span className="hint" id="a-email-e" style={{ color: 'var(--error)' }}>Enter an email address like you@example.com.</span>}
          </div>
          {!isForgot && (
            <div className="field">
              <label htmlFor="a-pw">Password</label>
              <input id="a-pw" className="input" type="password" value={f.password} onChange={set('password')} placeholder="••••••••" autoComplete={isSignup ? 'new-password' : 'current-password'} />
            </div>
          )}
          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 8 }} disabled={busy}>
            {busy ? 'One moment…' : isForgot ? 'Send reset link' : isSignup ? 'Create free account' : 'Sign in'}
          </button>
          {!isForgot && !isSignup && (
            <p className="switch-line">
              <button type="button" onClick={() => onNav('forgot')}>Forgot password?</button>
            </p>
          )}
          <p className="switch-line">
            {isForgot
              ? <>Remembered it? <button type="button" onClick={() => onNav('login')}>Sign in</button></>
              : isSignup
                ? <>Already a member? <button type="button" onClick={() => onNav('login')}>Sign in</button></>
                : <>New here? <button type="button" onClick={() => onNav('signup')}>Join free</button></>}
          </p>
        </form>
      </div>
      <aside className="auth-side inverse" aria-label="Scripture">
        <p className="mk-mark">A word for the road</p>
        <blockquote>“Therefore encourage one another and build one another up, just as you are doing.”</blockquote>
        <cite><b>1 Thessalonians 5:11</b></cite>
      </aside>
    </div>
  );
}

function Onboarding({ onComplete, onNav, stage }) {
  const [sel, setSel] = useState(stage || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const go = async () => {
    if (!sel) return;
    setBusy(true);
    setError(null);
    try {
      await onComplete(sel);
    } catch (err) {
      setError(typeof authErrorMessage === 'function' ? authErrorMessage(err) : (err.message || 'Could not save your stage.'));
      setBusy(false);
    }
  };
  const onKey = e => {
    const i = STAGE_ORDER.indexOf(sel);
    if (['ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); setSel(STAGE_ORDER[(i + 1) % 4]); }
    if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); setSel(STAGE_ORDER[(i + 3) % 4]); }
  };
  return (
    <div className="onb" data-screen-label="03 Onboarding">
      <header className="onb-top"><div className="wrap"><Brand onClick={() => onNav('landing')} /><div className="progress">Step 1 of 1 <i></i></div></div></header>
      <main className="onb-main">
        <div className="wrap"><div className="onb-inner rise">
          <p className="mk-mark">{stage ? 'Your profile' : 'One question'}</p>
          <h1 className="display">Where are you right now?</h1>
          <p className="onb-lead">We'll match your Daily Word and Table to your stage. You can change this anytime.</p>
          {error && <p className="hint" role="alert" style={{ color: 'var(--error)', textAlign: 'center' }}>{error}</p>}
          <div className="stage-grid" role="radiogroup" aria-label="Your life stage" onKeyDown={onKey}>
            {STAGE_ORDER.map(id => {
              const s = STAGES[id];
              return (
                <button key={id} className="stage-opt" data-s={id} role="radio" aria-checked={sel === id} tabIndex={sel ? (sel === id ? 0 : -1) : (id === 'seeking' ? 0 : -1)} onClick={() => setSel(id)}>
                  <span className="stage-ico"><Icon name={s.icon} /></span>
                  <span><h3>{s.label}</h3><p>{s.note}</p></span>
                  <span className="radio">{sel === id && <Icon name="check" />}</span>
                </button>
              );
            })}
          </div>
          <div className="onb-foot">
            <button className="btn btn-primary" style={{ minWidth: 240 }} disabled={!sel || busy} onClick={go}>{busy ? 'One moment…' : stage ? 'Save stage' : <>Continue <Icon name="arrow-right" /></>}</button>
            {stage && <button className="btn btn-text" disabled={busy} onClick={() => onNav('dashboard')}>Cancel</button>}
            <p>Anonymous to other members. Only first name + city ever appear on the Table.</p>
          </div>
        </div></div>
      </main>
    </div>
  );
}

Object.assign(window, { AuthPage, Onboarding });
