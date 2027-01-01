// The LeetCode questions: their data, and how the player gets its steps from them.
import { data } from './ui.js';
import { py, track } from './draw.js';
import { toFrames } from './auto.js';
import * as Py from './python.js';

export async function question(n) { const where = (await data('qindex'))[n]; return where ? (await data('q/' + where))[n] : null; }
export const canSolve = async () => new Set(Object.keys(await data('qindex')));

// Reads what a person types for a Python value: [1, 2], "abc", True, None ...
export function literal(text) {
  let i = 0; const T = text.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'"), ws = () => { while (/\s/.test(T[i] || '')) i++; }, no = m => { throw new Error(m); };
  const val = () => {
    ws(); const c = T[i];
    if (c === '[' || c === '(') {
      const z = c === '[' ? ']' : ')', L = []; i++; ws();
      while (T[i] !== z) { if (i >= T.length) no(`A ${z} is missing at the end.`); L.push(val()); ws(); if (T[i] === ',') { i++; ws(); } else if (T[i] !== z) no(i >= T.length ? `A ${z} is missing at the end.` : `I expected a comma before ${T.slice(i, i + 8)}`); }
      i++; return L;
    }
    if (c === '"' || c === "'") { const e = T.indexOf(c, i + 1); if (e < 0) no('The quote at the end of a text is missing.'); const s = T.slice(i + 1, e); i = e + 1; return s; }
    const m = T.slice(i).match(/^(-?\d+(?:\.\d+)?|True|False|None|null|true|false)(?![\w.])/); if (!m) no(T.slice(i).trim() ? `I do not understand ${T.slice(i, i + 12).trim()}. Use numbers, "text" in quotes, and lists like [1, 2, 3].` : 'Something is missing here.');
    i += m[0].length; return { True: true, true: true, False: false, false: false, None: null, null: null }[m[0]] ?? (/^(None|null)$/.test(m[0]) ? null : Number(m[0]));
  };
  const v = val(); ws(); if (i < T.length) no(`I do not understand the end: ${T.slice(i, i + 12)}`); return v;
}
const kind = v => (v === null ? 'None' : Array.isArray(v) ? 'a list' : typeof v === 'number' ? 'a number' : typeof v === 'string' ? 'a text' : 'True or False');
const kinds = (L, deep = 0) => { const s = new Set(L.map(kind)), inner = L.filter(Array.isArray).flat(); return { s, in: inner.length && deep < 4 ? kinds(inner, deep + 1) : null }; };
function fits(v, K, name) {
  if (!K.s.has(kind(v))) throw new Error(`${name}: ${kind(v) === 'None' ? 'None' : kind(v)} does not fit here. I need ${[...K.s].join(' or ')}.`);
  if (typeof v === 'number' && Math.abs(v) > 1e9) throw new Error(`${name}: please use smaller numbers.`);
  if (typeof v === 'string' && v.length > 40) throw new Error(`${name}: please use at most 40 letters, so that the picture stays readable.`);
  if (Array.isArray(v)) { if (v.length > 16) throw new Error(`${name}: please use at most 16 things in one list, so that the picture stays readable.`); if (K.in) v.forEach(x => fits(x, K.in, name)); }
}
const up = L => L.every((x, i) => !i || L[i - 1] <= x), nums = v => Array.isArray(v) && v.length > 2 && v.every(x => typeof x === 'number'), all = v => (Array.isArray(v) ? v.flatMap(all) : [v]);

// Everything that the player needs for one question.
export function playable(q, name) {
  const cls = q.ret === 'class', special = (q.args || [])[0], spec = { fn: q.fn, args: q.args, ret: q.ret, trie: (q.pic || '').match(/trie:(\w+)/)?.[1] || null };
  const names = cls ? [] : special === 'cycle' ? ['The list', 'The last box points back to place … (-1: to nothing)'] : special === 'cross' ? ['First list, its own part', 'Second list, its own part', 'The part that both share'] : special === 'at' ? ['The list', 'The number in the box to delete'] : q.ex.map((_, i) => q.names[i] || 'value ' + (i + 1));
  const E = q.tests.map(t => t[0]), K = q.ex.map((_, i) => kinds([q.ex, ...E].map(a => a[i])));
  const key = JSON.stringify, more = E.filter(a => key(a).length < 200 && key(a) !== key(q.ex)); let no = 0;
  const run = async a => { const r = await Py.trace([q.sol, JSON.stringify(q.notes), JSON.stringify(spec), JSON.stringify(a)]); if (r.error) throw new Error(/more than 10 seconds|Stopped/.test(r.error) ? 'This runs for too long. Please try smaller numbers.' : /could not start/.test(r.error) ? r.error : `The solution cannot work with this input (${r.error.slice(0, 120)}). Look at the example: does your input look the same?`); if (!r.steps.length) throw new Error('Nothing happens with this input. Try another one.'); return Object.assign(track(toFrames(q, r)), { cut: r.cut }); };
  return {
    name, idea: '', code: q.sol.split('\n').map(c => [c]), fields: names, other: 'Another example', def: () => q.ex, texts: a => (cls ? [] : a.map(x => py(x))), make: a => (a === q.ex ? track(toFrames(q, q)) : run(a)),
    next: () => { const L = [...more, q.ex]; return L[no++ % L.length]; },
    parse: T => T.map((t, i) => { const s = t.trim(), name = names[i].length > 20 ? names[i].split(',')[0] : names[i]; if (!s) throw new Error(`${name} is empty.`); let v; const S = K[i].s; try { v = S.has('a text') && !S.has('a list') && !/^["'“]/.test(s) ? s : S.has('a list') && !/^[[(]/.test(s) ? literal(`[${s}]`) : literal(s); } catch (e) { throw new Error(`${name}: ${e.message}`); } fits(v, K[i], name); return v; }),
    warn: (a, F) => {
      const W = []; if (F.cut) W.push('This run is very long, so you see the first 260 steps.');
      if (!cls) a.forEach((v, i) => { const L = E.map(x => x[i]); if (nums(v) && !up(v) && L.filter(nums).length > 2 && L.filter(nums).every(up)) W.push(`In all examples, ${names[i]} is sorted from small to big. Yours is not, so the answer can be wrong.`); const N = x => all(x).filter(y => typeof y === 'number'), lo = Math.min(...L.flatMap(N)); if (lo >= 0 && N(v).some(x => x < 0)) W.push(`The examples for ${names[i]} have no negative numbers. With them, the answer can be wrong.`); });
      return W.join(' ');
    },
  };
}
