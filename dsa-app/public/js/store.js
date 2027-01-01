// Everything the learner did is kept on this device (localStorage). Only with a login it is also saved online (together.js).
const KEY = 'dsa-step-by-step';
const empty = () => ({ v: 1, days: {}, steps: {}, topics: {}, solved: {}, cards: {}, quiz: {}, code: {}, seen: {}, help: {}, notes: {}, use: [], theme: '', size: 1, last: null });
let s = empty(), ok = true;
try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { ok = false; }
export const S = s;
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ok = false; } return ok; };
const look = ['theme', 'size', 'speed']; // belongs to the device, not to the person
let told = ''; const hooks = []; export const onSave = f => hooks.push(f);
export const syncable = () => Object.fromEntries(Object.entries(S).filter(([k]) => !look.includes(k)));
export function save() { const r = write(), now = JSON.stringify(syncable()); if (now !== told) { const first = !told; told = now; if (!first) hooks.forEach(f => f()); } return r; }
told = JSON.stringify(syncable());
const pad = n => String(n).padStart(2, '0');
export const day = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export function touch() { const t = day(); if (S.use.at(-1) !== t) { S.use.push(t); S.use = S.use.slice(-400); save(); } }
export function streak() { let n = 0; const U = new Set(S.use); let k = U.has(day()) ? 0 : -1; while (U.has(day(k))) { n++; k--; } return n; }
export function toggle(group, key, val) { if (S[group][key]) delete S[group][key]; else S[group][key] = val ?? day(); touch(); save(); return !!S[group][key]; }
// Questions come back after 2 days and after 2 weeks, like in Book 3.
export function solve(n) { const o = S.solved[n]; if (!o) S.solved[n] = { on: day(), due: day(2), step: 1 }; else if (o.due && o.due <= day()) { if (o.step === 1) { o.step = 2; const d = new Date(o.on + 'T12:00'); d.setDate(d.getDate() + 14); const x = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; o.due = x > day() ? x : day(7); } else o.due = null; } touch(); save(); }
export const dueQuestions = () => Object.entries(S.solved).filter(([, o]) => o.due && o.due <= day()).map(([n]) => n);
// Flashcards: the better you know a card, the later it comes back.
const WAIT = [1, 2, 7, 14, 30];
export function card(id, knew) { const c = S.cards[id] || { b: 0 }; c.b = knew ? Math.min(c.b + 1, WAIT.length) : 0; c.due = knew ? day(WAIT[c.b - 1]) : day(); S.cards[id] = c; touch(); save(); }
export const dueCards = () => Object.entries(S.cards).filter(([, c]) => c.due <= day()).map(([id]) => id);
export function restore(text) { const o = JSON.parse(text); if (!o || o.v !== 1 || typeof o.days !== 'object') throw new Error('This is not a progress file from this app.'); const e = empty(); for (const k of Object.keys(e)) S[k] = k in o && typeof o[k] === typeof e[k] ? o[k] : e[k]; save(); }
// Progress from another device. replace: take it as it is. merge: nothing that was done on one of the two gets lost.
export function replace(o) { const e = empty(); for (const k of Object.keys(e)) if (!look.includes(k)) S[k] = o && k in o && typeof o[k] === typeof e[k] && Array.isArray(o[k]) === Array.isArray(e[k]) ? structuredClone(o[k]) : e[k]; write(); told = JSON.stringify(syncable()); }
export function merge(o) {
  const both = (k, pick) => { const a = S[k], b = o[k] && typeof o[k] === 'object' ? o[k] : {}; for (const x of Object.keys(b)) a[x] = x in a ? pick(a[x], b[x]) : structuredClone(b[x]); }, mine = a => a, early = (a, b) => (String(b) < String(a) ? b : a);
  for (const k of ['days', 'steps', 'topics', 'seen']) both(k, early); both('solved', (a, b) => ((b.step || 0) > (a.step || 0) || (b.step === a.step && !b.due && a.due) ? b : a)); both('cards', (a, b) => (String(b.due) > String(a.due) ? b : a)); both('quiz', (a, b) => Math.max(a, b)); both('code', mine); both('help', mine); both('notes', (a, b) => (String(b.on) > String(a.on) ? b : a));
  S.use = [...new Set([...S.use, ...(Array.isArray(o.use) ? o.use : [])])].sort().slice(-400); write(); told = JSON.stringify(syncable());
}
export function reset() { Object.assign(S, empty(), { theme: S.theme, size: S.size }); save(); }
