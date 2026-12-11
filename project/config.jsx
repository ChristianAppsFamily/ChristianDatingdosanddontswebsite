/* config.jsx — backend wiring: Supabase client + auth/payment helpers

   Shared Supabase project for website + iOS + Android (rprxrikowttufcmlbijy).
   Stripe runs entirely server-side (Edge Functions). Price IDs and secret keys live in
   Supabase secrets, never in this file. See BACKEND.md.
   Optional overrides: window.__CDDD_CONFIG__ = { SUPABASE_URL, ... } before this script.
*/

const CONFIG = Object.assign({
  // SUPABASE (anon key is public by design)
  SUPABASE_URL: 'https://rprxrikowttufcmlbijy.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_cKBbZ4LNz3N2bOa4OaxO-A_qNSb9Ok2',

  // APP STORES
  APP_STORE_URL: 'https://apps.apple.com/us/app/christian-dating-dos-and-donts/id911295588',
  PLAY_STORE_URL: '',
}, (typeof window !== 'undefined' && window.__CDDD_CONFIG__) || {});

function isSupabaseConfigured() {
  return (
    !!CONFIG.SUPABASE_URL &&
    !CONFIG.SUPABASE_URL.includes('YOUR_PROJECT') &&
    !!CONFIG.SUPABASE_ANON_KEY &&
    CONFIG.SUPABASE_ANON_KEY !== 'YOUR_ANON_KEY'
  );
}

let sb = null;
if (isSupabaseConfigured() && typeof window !== 'undefined' && window.supabase) {
  try {
    sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  } catch (e) {
    console.error('[config] Failed to create Supabase client:', e);
    sb = null;
  }
}

const MIN_PASSWORD_LENGTH = 6;
const PROFILE_COLUMNS = 'id,name,city,stage,is_premium,subscription_status,current_period_end,stripe_customer_id';
const PROFILE_STAGES = ['seeking', 'dating', 'engaged', 'starting'];

function normalizeStage(value) {
  if (value === 'over') return 'starting';
  return PROFILE_STAGES.includes(value) ? value : null;
}

async function isGoogleSignInEnabled() {
  if (!sb) return false;
  try {
    const response = await fetch(new URL('/auth/v1/settings', CONFIG.SUPABASE_URL), {
      headers: { apikey: CONFIG.SUPABASE_ANON_KEY },
    });
    if (!response.ok) return false;
    const settings = await response.json();
    return settings.external?.google === true;
  } catch {
    return false;
  }
}

function timeAgo(input) {
  if (!input) return 'just now';
  const then = new Date(input).getTime();
  if (Number.isNaN(then)) return String(input);
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 45) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(input).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function profileFromRow(row, authUser) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name?.trim() || 'You',
    city: row.city?.trim() || 'somewhere',
    stage: normalizeStage(row.stage),
    is_premium: !!row.is_premium,
    subscription_status: row.subscription_status || null,
    current_period_end: row.current_period_end || null,
    has_billing: !!row.stripe_customer_id,
    email: row.email || authUser?.email || '',
  };
}

async function fetchUserRow(userId) {
  if (!sb || !userId) return null;
  const { data, error } = await sb.from('users').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

function authErrorMessage(err) {
  const msg = (err && (err.message || err.error_description || err.msg)) || String(err || 'Something went wrong');
  if (/invalid login credentials/i.test(msg)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Confirm your email first. Check your inbox for the link.';
  if (/user already registered/i.test(msg)) return 'An account with that email already exists. Sign in instead.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Wait a moment and try again.';
  return msg;
}

async function signUpUser({ email, password, name, city }) {
  if (!sb) throw new Error('Supabase not configured');
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: { name, city },
      emailRedirectTo: getOAuthRedirectUrl(),
    },
  });
  if (error) throw error;
  return data;
}

async function signInUser({ email, password }) {
  if (!sb) throw new Error('Supabase not configured');
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

async function resetPassword(email) {
  if (!sb) throw new Error('Supabase not configured');
  const redirectTo = (typeof window !== 'undefined' ? window.location.origin : '') + '/auth/callback?reset=1';
  const { data, error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
  return data;
}

async function signOutUser() {
  if (!sb) return;
  try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { console.error('[auth] signOut', e); }
}

function currentTrialPlan(search = window.location.search) {
  const plan = new URLSearchParams(search).get('plan');
  return plan === 'monthly' || plan === 'annual' ? plan : null;
}

function getOAuthRedirectUrl() {
  const url = new URL('/auth/callback', window.location.origin);
  const plan = currentTrialPlan();
  if (plan) url.searchParams.set('plan', plan);
  return url.href;
}

async function signInWithGoogle() {
  if (!sb) throw new Error('Supabase not configured');
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: getOAuthRedirectUrl() },
  });
  if (error) throw error;
}

function isOAuthCallbackUrl() {
  const hash = window.location.hash || '';
  const params = new URLSearchParams(window.location.search);
  return (
    hash.includes('access_token') ||
    hash.includes('refresh_token') ||
    params.has('code') ||
    params.get('oauth') === '1'
  );
}

async function handleOAuthCallback() {
  if (!sb) return null;
  const { data: { session }, error } = await sb.auth.getSession();
  if (error || !session?.user) return null;
  const profile = await loadCurrentProfile(session.user);
  return { profile, hasStage: !!profile?.stage };
}

function clearOAuthUrlParams() {
  window.history.replaceState({}, '', window.location.pathname);
}

async function updateUserRow(userId, patch) {
  if (!sb || !userId) throw new Error('Sign in again to update your profile.');
  const { data, error } = await sb.from('users').update(patch).eq('id', userId).select(PROFILE_COLUMNS).single();
  if (error) throw error;
  return data;
}

async function loadCurrentProfile(user) {
  if (!sb) return null;
  if (!user) {
    const { data } = await sb.auth.getUser();
    user = data.user;
  }
  if (!user) return null;
  const metadata = user.user_metadata || {};
  let row = await fetchUserRow(user.id);
  if (!row) {
    const name = metadata.name ?? metadata.first_name ?? metadata.full_name;
    const { error } = await sb.from('users').upsert({
      id: user.id, email: user.email,
      name: typeof name === 'string' && name.trim() || 'You',
      city: typeof metadata.city === 'string' && metadata.city.trim() || 'somewhere',
    }, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
    row = await fetchUserRow(user.id);
  }
  const signupStage = normalizeStage(metadata.stage);
  if (row?.stage === null && signupStage) {
    const { data, error } = await sb.from('users').update({ stage: signupStage })
      .eq('id', user.id).is('stage', null).select(PROFILE_COLUMNS).maybeSingle();
    if (error) throw error;
    row = data || await fetchUserRow(user.id);
  }
  return profileFromRow(row, user);
}

/* Pull a readable message out of a supabase.functions.invoke error. */
async function functionErrorMessage(error, fallback) {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch (e) { /* response body was not JSON */ }
  return fallback;
}

/* Calls an Edge Function with the member's session and redirects to the URL it returns.
   Returns { ok: true } after redirecting, or { ok: false, message }. */
async function redirectViaFunction(name, body, failMessage) {
  if (!isSupabaseConfigured() || !sb) return { ok: false, message: failMessage };
  try {
    const { data, error } = await sb.functions.invoke(name, { body });
    if (error) return { ok: false, message: await functionErrorMessage(error, failMessage) };
    if (!data?.url) return { ok: false, message: failMessage };
    window.location.href = data.url;
    return { ok: true };
  } catch (e) {
    console.error(`[stripe] ${name} failed:`, e);
    return { ok: false, message: failMessage };
  }
}

/* Start Stripe Checkout (7-day free trial, card required). Server derives the user from the session. */
function startCheckout(plan) {
  return redirectViaFunction(
    'create-checkout-session',
    { plan: plan === 'monthly' ? 'monthly' : 'annual' },
    'Checkout could not start. Please try again.',
  );
}

/* Open the Stripe Billing Portal (cancel, update card, invoices). */
function openBillingPortal() {
  return redirectViaFunction('create-portal-session', {}, 'Billing could not open. Please try again.');
}

Object.assign(window, {
  CONFIG,
  sb,
  isSupabaseConfigured,
  timeAgo,
  profileFromRow,
  fetchUserRow,
  authErrorMessage,
  signUpUser,
  signInUser,
  resetPassword,
  signOutUser,
  getOAuthRedirectUrl,
  signInWithGoogle,
  isOAuthCallbackUrl,
  handleOAuthCallback,
  clearOAuthUrlParams,
  updateUserRow,
  loadCurrentProfile,
  startCheckout,
  openBillingPortal,
});
