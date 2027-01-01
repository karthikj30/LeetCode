// Everything the learner did is kept on this device only (localStorage). Nothing is sent anywhere.
const KEY = 'dsa-step-by-step';
const empty = () => ({ v: 1, days: {}, steps: {}, topics: {}, solved: {}, cards: {}, quiz: {}, code: {}, seen: {}, help: {}, notes: {}, use: [], theme: '', size: 1, last: null });
let s = empty(), ok = true;
try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { ok = false; }
export const S = s;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ok = false; } return ok; }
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
export function reset() { Object.assign(S, empty(), { theme: S.theme, size: S.size }); save(); }
