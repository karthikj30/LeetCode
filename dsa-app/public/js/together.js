// Login (Clerk) and everything that two partners share. Without login the app works as before, only on this device.
import { S, save, onSave, merge, replace, syncable } from './store.js';
import { toast } from './ui.js';

const X = { config: null, up: false, user: null, me: null, space: null, partner: null, items: new Map(), seq: 0, loaded: false, failed: '' }, ears = new Set(), K = 'dsa-sync';
const L = (() => { try { return { user: null, rev: 0, dirty: false, read: 0, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch { return { user: null, rev: 0, dirty: false, read: 0 }; } })(), keep = () => { try { localStorage.setItem(K, JSON.stringify(L)); } catch { /* private window */ } };
export const state = X;
export const listen = f => { ears.add(f); return () => ears.delete(f); };
const tell = () => { for (const f of [...ears]) f(); };
export const me = () => X.me, partner = () => X.partner, space = () => X.space, signedIn = () => !!X.user;
const list = () => [...X.items.values()].filter(x => !x.gone);
export const all = kind => list().filter(x => x.kind === kind).sort((a, b) => +a.id - +b.id);
export const find = (by, kind, ref) => list().find(x => x.by === by && x.kind === kind && x.ref === ref);
export const replies = id => all('reply').filter(r => r.body.to === id);
export const reactions = id => all('react').filter(r => r.body.to === id);
// Things from the partner that were not looked at yet.
export const fresh = () => (X.partner ? list().filter(x => x.by === X.partner.id && x.seq > L.read && ['msg', 'reply', 'help', 'react'].includes(x.kind)).length : 0);
export const looked = () => { if (X.seq > L.read) { L.read = X.seq; keep(); tell(); } };
// "I am in the video call": for three hours after somebody started it.
export const live = by => { const w = find(by, 'watch', 'now'); return w && Date.now() - new Date(w.at) < 3 * 3600e3 ? w : null; };

/* ---- talk to the server ---- */
async function api(action, body) {
  const t = await window.Clerk?.session?.getToken(); if (!t) throw new Error('Please sign in.');
  const r = await fetch('api/' + action, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'The server did not answer. Please try again.'), { status: r.status }); return j;
}
const friendly = e => (e instanceof TypeError ? 'No internet. Please try again later.' : e.message);
// Runs something and says it when it fails.
export async function act(action, body = {}, quiet) { try { const r = await api(action, body); if (r.item) { X.items.set(r.item.id, r.item); tell(); } return r; } catch (e) { if (!quiet) toast(friendly(e)); return null; } }
// A tag or a note that could not be sent (no internet) is sent later.
const later = (kind, ref, r) => { if (r || !['help', 'note'].includes(kind)) return; L.redo = { ...L.redo, [kind + ':' + ref]: 1 }; keep(); };
export async function put(kind, ref, b) { if (!X.space) { if (L.user) later(kind, ref); return null; } const r = await act('put', { kind, ref, ...b }, true); later(kind, ref, r); return r; }
export async function drop(kind, ref) { if (!X.space) { if (L.user) later(kind, ref); return; } const i = X.me && find(X.me.id, kind, ref); if (i) i.gone = true; tell(); later(kind, ref, await act('drop', { kind, ref }, kind !== 'watch')); tell(); }
const local = { help: ref => { const h = S.help[ref]; return h && { title: h.t, url: h.u, text: h.x || '' }; }, note: ref => { const n = S.notes[ref]; return n?.s && { title: n.t, url: n.u, text: n.x }; } };
function resend() { const R = Object.keys(L.redo || {}); if (!R.length || !X.space) return; L.redo = {}; keep(); for (const x of R) { const [kind, ref] = x.split(':'), b = local[kind](ref); if (b) put(kind, ref, b); else drop(kind, ref); } }
export async function remove(id) { const r = await act('drop', { id }); if (r?.ok) { const i = X.items.get(id); if (i) i.gone = true; tell(); } }
export const reply = async (to, text) => !!(await act('put', { kind: 'reply', to, text }));
export const message = async text => !!(await act('put', { kind: 'msg', text }));
export const react = (to, emoji) => act('put', { kind: 'react', to, emoji });

/* ---- progress of this account on all devices ---- */
let pushing = null, retry = null;
async function push() {
  clearTimeout(retry); if (!X.user || !X.loaded || !L.dirty) return; if (pushing) return pushing;
  pushing = (async () => { for (let i = 0; i < 4 && L.dirty; i++) { L.dirty = false; keep(); let r; try { r = await api('save', { state: syncable(), base: L.rev }); } catch (e) { L.dirty = true; keep(); if (e.status !== 401 && e.status !== 413) retry = setTimeout(push, 30000); return; } L.rev = r.rev; if (r.conflict) { merge(r.state); L.dirty = true; } keep(); } })().finally(() => { pushing = null; });
  return pushing;
}
onSave(() => { L.dirty = true; keep(); clearTimeout(retry); retry = setTimeout(push, 5000); });

let polling = null, timer = null, near = false, rounds = 0;
export const close = b => { near = b; plan(); };
function plan() { clearTimeout(timer); if (X.user && !document.hidden) timer = setTimeout(pull, near ? 6000 : 30000); }
export function pull(everything) {
  if (!X.user) return Promise.resolve(); if (polling) return polling;
  const uid = X.user.id, first = !X.loaded, since = first || everything === true || ++rounds % 15 === 0 ? 0 : X.seq, other = L.user && L.user !== uid;
  polling = (async () => {
    let whole = false;
    try {
      const r = await api(`all?since=${since}&rev=${L.user === uid ? L.rev : 0}`); if (X.user?.id !== uid) return;
      const old = X.partner?.id, had = !!X.space; X.me = r.me; X.space = r.space; X.partner = r.partner; whole = !!since && !!r.space && old !== r.partner?.id; if (!since || !r.space) X.items.clear(); r.items.forEach(i => X.items.set(i.id, i)); X.seq = r.seq; X.failed = '';
      let changed = false;
      if (first && L.user !== uid) { if (other) { replace(r.state || null); changed = true; L.dirty = false; } else if (r.state) { merge(r.state); changed = L.dirty = true; } else L.dirty = true; if (L.user !== uid) L.read = 0; L.user = uid; L.rev = r.rev; L.redo = {}; }
      else if (r.state && r.rev > L.rev) { if (L.dirty) merge(r.state); else replace(r.state); L.rev = r.rev; changed = true; }
      X.loaded = true; keep(); if (r.space && (first || !had)) share(); resend(); if (L.dirty) push(); if (changed) dispatchEvent(new Event('dsa-progress')); tell();
    } catch (e) { X.failed = friendly(e); if (e.status === 401 && !window.Clerk?.session) { X.user = null; } tell(); } finally { polling = null; plan(); }
    if (whole) await pull(true); // somebody came or left: read everything again
  })(); return polling;
}
// Questions and notes that were written before there was a partner.
function share() { for (const [kind, all] of [['help', S.help], ['note', S.notes]]) for (const ref of Object.keys(all)) { const b = local[kind](ref); if (b && !find(X.me.id, kind, ref)) put(kind, ref, b); } }
addEventListener('online', () => { if (X.user) pull(); else if (L.user) start(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); else if (X.user) pull(); });

/* ---- login ---- */
const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => no(new Error('The login could not be loaded. Are you online?')); document.head.append(s); });
const looks = () => { const c = getComputedStyle(document.documentElement), v = n => c.getPropertyValue(n).trim(); return { variables: { colorPrimary: v('--fill'), colorPrimaryForeground: v('--onfill'), colorBackground: v('--card'), colorForeground: v('--ink'), colorMutedForeground: v('--soft'), colorInput: v('--paper'), colorInputForeground: v('--ink'), colorNeutral: v('--ink'), fontFamily: v('--sans'), fontSize: '1rem', borderRadius: '11px' } }; };
let starting = null;
export function start() {
  return (starting ??= (async () => {
    X.config = await fetch('api/config', { cache: 'no-store' }).then(r => (r.ok ? r.json() : { on: false })); if (!X.config.on) { X.up = true; tell(); return; }
    const domain = atob(X.config.key.split('_')[2]).replace(/\$$/, ''), base = `https://${domain}/npm/@clerk/`; if (!/^[a-z0-9.-]+$/.test(domain)) throw new Error('The login has a wrong key.');
    await load(base + 'ui@1/dist/ui.browser.js');
    const s = document.createElement('script'); await new Promise((ok, no) => { s.src = base + 'clerk-js@6/dist/clerk.browser.js'; s.async = true; s.crossOrigin = 'anonymous'; s.dataset.clerkPublishableKey = X.config.key; s.onload = ok; s.onerror = () => no(new Error('The login could not be loaded. Are you online?')); document.head.append(s); });
    // After the login Clerk wants to open a page. In this app that is only another "#/…", without loading everything again.
    const to = how => u => { const x = new URL(u, location.href); if (x.origin === location.origin && x.pathname === location.pathname) { if (x.hash && x.hash !== location.hash) { if (how) location.replace(x.hash); else location.hash = x.hash; } } else location.assign(x); return Promise.resolve(); };
    await window.Clerk.load({ ui: { ClerkUI: window.__internal_ClerkUICtor }, appearance: looks(), telemetry: false, routerPush: to(false), routerReplace: to(true) }); X.up = true; window.Clerk.addListener(({ user }) => seen(user)); seen(window.Clerk.user); tell();
  })().catch(e => { X.failed = friendly(e); starting = null; tell(); }));
}
function seen(user) { const id = user?.id || null; if (id === (X.user?.id || null)) return; Object.assign(X, { user: user || null, me: null, space: null, partner: null, seq: 0, loaded: false, failed: '' }); X.items.clear(); tell(); if (user) pull(); else clearTimeout(timer); }
export function signIn() { const here = location.href; window.Clerk.openSignIn({ appearance: looks(), fallbackRedirectUrl: here, signUpFallbackRedirectUrl: here }); }
export async function signOut() { if (L.dirty) await push(); if (L.dirty && !confirm('Your last changes are not saved online yet. Sign out anyway?')) return; await window.Clerk.signOut(() => {}); seen(null); }
// After "Delete my data online": this device must not send everything again.
export async function forget() { L.dirty = false; L.user = null; L.rev = 0; keep(); await window.Clerk.signOut(() => {}); seen(null); }
export const account = () => window.Clerk.openUserProfile({ appearance: looks() });
export const firstName = () => (X.user?.firstName || X.user?.username || '').slice(0, 24);
// The login is loaded at the start only for people who used it before, or when somebody opens "Together".
if (L.user || /__clerk|sso-callback/.test(location.href) || /^#\/together/.test(location.hash)) start();

/* ---- video call ---- */
const MEET = /(?:https:\/\/)?meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/i;
const open = u => window.open(u, '_blank', 'noopener');
// Starts a call. The partner sees it everywhere in the app and comes with one tap.
export async function meet(title = '', url = '', video = '') {
  if (!X.space) { location.hash = '#/together'; return; }
  const on = live(X.partner?.id), known = on?.body.meet || X.space.room; let w = null;
  if (known) open(known); else w = window.open('about:blank', '_blank');
  let link = known, why = ''; if (!link) { const r = await act('meet'); if (!r) { w?.close(); return; } link = r.meet; why = r.why; if (link && r.fresh && !X.space.room) { const s = await act('room', { room: link }, true); if (s) X.space.room = s.room; } }
  if (!link) { w?.close(); ask(title, url, video, why); return; } if (w) { w.opener = null; w.location.replace(link); }
  await go(link, title, url, video);
}
export const join = () => { const w = live(X.partner?.id); if (w) open(w.body.meet); };
export const again = () => { const w = live(X.me?.id); if (w) open(w.body.meet); };
export const over = () => drop('watch', 'now');
async function go(link, title, url, video) { if (await act('put', { kind: 'watch', title, url, video, meet: link })) { toast(X.partner ? `${X.partner.name || 'Your partner'} sees now that you are in the call.` : 'The call is open.'); tell(); } }
const SCOPE = 'https://www.googleapis.com/auth/meetings.space.created';
function ask(title, url, video, why) {
  document.querySelector('dialog.dlg')?.remove(); const d = document.createElement('dialog'); d.className = 'dlg fld';
  d.innerHTML = `<form method="dialog"><h2>Make your video room</h2><p>You do this only once. After that, one tap is enough for both of you.</p><ol class="hand"><li><button type="button" class="btn sm new">Open a new Google Meet</button></li><li>Copy the link of the meeting there. It looks like <b>meet.google.com/abc-defg-hij</b>.</li><li><label>Come back and put the link here<input type="text" class="lk" inputmode="url" autocomplete="off" placeholder="meet.google.com/…"></label></li></ol>${why === 'no-permission' ? '<p>Or let the app do it: <button type="button" class="btn alt sm gg">Allow it with Google</button></p>' : ''}<p class="err" role="alert" hidden></p><div class="row"><button type="button" class="btn ok">Save our room</button><button class="btn alt">Close</button></div></form>`;
  document.body.append(d); const $ = s => d.querySelector(s); $('.new').onclick = () => open('https://meet.google.com/new'); d.onclose = () => d.remove();
  // The person signed in with Google, but without the permission to make meetings: ask Google for it once.
  if ($('.gg')) $('.gg').onclick = async () => { try { const a = X.user.externalAccounts.find(x => /google/.test(x.provider)), r = await a.reauthorize({ additionalScopes: [SCOPE], redirectUrl: location.href }); location.href = r.verification.externalVerificationRedirectURL.href; } catch (e) { console.warn(e); $('.err').hidden = false; $('.err').textContent = 'Google did not allow it. Please use the three steps above.'; } };
  $('.ok').onclick = async () => { const m = $('.lk').value.match(MEET), e = $('.err'); if (!m) { e.hidden = false; e.textContent = 'This is not a Google Meet link. Please copy it again.'; $('.lk').focus(); return; } const r = await act('room', { room: 'https://meet.google.com/' + m[1].toLowerCase() }); if (!r) return; X.space.room = r.room; d.close(); await go(r.room, title, url, video); };
  $('.lk').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.ok').click(); } }; d.showModal();
}
