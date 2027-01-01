// Turns the recorded run of a solution (see trace.py) into pictures. One question file -> the steps for the player.
//
// The pictures are chosen from the values: a list becomes boxes, a dictionary chips, a ListNode a chain, a TreeNode a tree ...
// Hints in the question file (P ...) add what the values cannot tell:
//   bars:a              a list as bars                     win:a:l:r          a frame from place l to place r
//   graph:edges:n       a graph from a list of pairs       (opt: dir, w = third value is a cost, adj = list of neighbours)
//   mark:set            nodes, cells or letters in this set are finished      cur:x     the node that x names is the current one
//   table:dp:a:b        a grid with the letters of a at the side and b on top (opt: one = a first empty row and column)
//   trie:root           dictionaries in dictionaries       forest:parent      a list of parents as trees
//   spans:list          pairs [start, end] as lines        cell:g:r:c         the current cell of a grid
//   bits:a,b            numbers as rows of lights          range:l:r:m        the possible answers from l to r on a number line
//   queens:list:n       a board with a queen in every row
//   hide:a,b            do not show                        text:a             only as text
import { py } from './draw.js';
const INF = { '1': Infinity, '-1': -Infinity };
const un = v => (v && typeof v === 'object' && !Array.isArray(v) ? ('$i' in v ? INF[v.$i] : '$q' in v ? v.$q : '$s' in v ? v.$s : v) : v);
const isNode = v => v && typeof v === 'object' && '$n' in v, flat = v => v === null || typeof v !== 'object' || '$i' in v || '$n' in v;
const isInt = v => Number.isInteger(v);
const mk = (...L) => Object.assign({}, ...L);

// A value as text.
function txt(v, N) {
  if (Array.isArray(v)) return '[' + v.map(x => txt(x, N)).join(', ') + ']';
  if (v && typeof v === 'object') {
    if ('$n' in v) return N && N[v.$n] ? txt(N[v.$n][0], N) : '?'; if ('$i' in v) return v.$i > 0 ? '∞' : '−∞'; if ('$q' in v) return txt(v.$q, N); if ('$s' in v) return '{' + v.$s.map(x => txt(x, N)).join(', ') + '}'; if ('$d' in v) return '{' + v.$d.map(([a, b]) => `${txt(a, N)}: ${txt(b, N)}`).join(', ') + '}';
  }
  return typeof v === 'number' && !Number.isInteger(v) && isFinite(v) ? String(Math.round(v * 1e4) / 1e4) : py(v);
}
const cell = (v, N) => (v === null ? 'None' : v === true ? 'T' : v === false ? 'F' : typeof v === 'number' || typeof v === 'string' ? v : '$i' in Object(v) ? INF[v.$i] : txt(v, N));

export function parsePic(s) { const P = {}; for (const t of (s || '').split(/\s+/).filter(Boolean)) { const [k, ...r] = t.split(':'); (P[k] ??= []).push(r); } return P; }

// Every node gets its place once, from all steps together, so that it does not jump later.
function placeList(steps) {
  let N = []; const first = []; for (const s of steps) { if (s.n) N = s.n; N.forEach((n, i) => { if (!first[i]) first[i] = { next: n[1], s: N }; else if (first[i].next === null && n[1] !== null) first[i].next = n[1]; }); }
  if (!N.length) return null;
  const A = (steps.find(s => s.n) || {}).n || [], pos = {}, pointed = new Set(A.map(n => n[1])); let row = 0;
  const lay = (i, r) => { let c = 0; while (i !== null && i !== undefined && !pos[i] && i < A.length) { pos[i] = [r, c++]; i = A[i][1]; } return c; };
  A.forEach((_, i) => { if (!pointed.has(i) && !pos[i]) { lay(i, row++); } }); A.forEach((_, i) => { if (!pos[i]) lay(i, row++); });
  let fresh = null, c = 0;
  for (let i = A.length; i < N.length; i++) { const t = first[i].next, p = t !== null ? pos[t] : null; if (p && p[1] === 0 && !Object.values(pos).some(q => q[0] === p[0] && q[1] === -1) && i < A.length + 2) pos[i] = [p[0], -1]; else { if (fresh === null) fresh = row++; pos[i] = [fresh, c++]; } }
  const min = Math.min(...Object.values(pos).map(p => p[1])); for (const k in pos) pos[k][1] -= min; return pos;
}
function treeNodes(N, used) {
  const kid = new Set(N.flatMap(n => [n[1], n[2]]).filter(x => x !== null)), out = []; let x = 0;
  const go = (i, y, p, seen) => { if (i === null || i === undefined || seen.has(i)) return; seen.add(i); go(N[i][1], y + 1, i, seen); out.push({ k: i, v: cell(N[i][0], N), x: x++, y, p }); go(N[i][2], y + 1, i, seen); };
  const seen = new Set(); N.forEach((_, i) => { if (!kid.has(i) && (!used || used.has(i))) go(i, 0, undefined, seen); }); return out;
}
// Places for the nodes of a graph: levels for a tree, a circle for everything else.
function placeGraph(ids, edges) {
  const n = ids.length, near = new Map(ids.map(k => [k, []])); edges.forEach(([a, b]) => { near.get(a)?.push(b); near.get(b)?.push(a); });
  const lv = new Map(), order = []; let parts = 0; for (const r of ids) { if (lv.has(r)) continue; parts++; const line = [r]; lv.set(r, 0); while (line.length) { const a = line.shift(); order.push(a); for (const b of near.get(a)) if (!lv.has(b)) { lv.set(b, lv.get(a) + 1); line.push(b); } } }
  if (parts === 1 && edges.length === n - 1 && n > 2) { const L = []; order.forEach(k => (L[lv.get(k)] ??= []).push(k)); return Object.fromEntries(L.flatMap((R, y) => R.map((k, i) => [k, [(i + 0.5) / R.length, L.length > 1 ? y / (L.length - 1) : 0.5]]))); }
  return Object.fromEntries(ids.map((k, i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [k, [0.5 + 0.47 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]]; }));
}
function trieNodes(root) {
  const out = []; let x = 0;
  const go = (d, k, name, y, p) => { const L = d && d.$d ? d.$d : [], sub = L.filter(([, v]) => v && v.$d), end = L.some(([, v]) => !(v && v.$d)); const a = x; sub.forEach(([c, v]) => go(v, k + '/' + c, c, y + 1, k)); out.push({ k, v: name, x: sub.length ? (a + x - 1) / 2 : x++, y, p, end }); };
  go(root, '', '·', 0, undefined); return out;
}

export function toFrames(q, run) {
  const steps = run.steps, M = run.meta || {}, P = parsePic(q.pic), opt = (k, i) => (P[k] || []).some(r => r[0] === i), hide = new Set((P.hide || []).flatMap(r => r[0].split(','))), asText = new Set((P.text || []).flatMap(r => r[0].split(',')));
  const isTree = steps.some(s => s.n && s.n.some(n => n.length === 3 && !Array.isArray(n[1]))) && !steps.some(s => s.n && s.n.some(n => n.length === 3 && n[2] !== null && q.args?.[0] === 'rand')) && q.args?.[0] !== 'rand', listPos = isTree ? null : steps.some(s => s.n && s.n.some(n => Array.isArray(n[1]))) ? null : placeList(steps);
  const grids = M.grid || {}, idx = M.idx || {}, stacks = new Set(M.stack || []), queues = new Set(M.queue || []), heaps = new Set(M.heap || []), iter = new Set(Object.values(M.iter || {}).flat()), indexNames = new Set([...Object.values(idx).flat(), ...Object.values(grids).flat()].filter(Boolean));
  const bitsOf = (P.bits || []).flatMap(r => r[0].split(',')), nbits = bitsOf.length ? Math.max(4, ...steps.flatMap(s => bitsOf.map(k => (s.v && typeof s.v[k] === 'number' && s.v[k] >= 0 ? s.v[k].toString(2).length : 0)))) : 0, ends = {};
  const F = []; let V = {}, N = [], calls = [], order = [], gpos = null, before = {}, loop = {}, no = 0; const when = {};
  for (const s of steps) {
    no++; for (const k in s.v || {}) when[k] = no; for (const k in s.i || {}) { if (s.i[k] < 0) delete loop[k]; else loop[k] = s.i[k]; }
    before = V; V = { ...V, ...(s.v || {}) }; for (const k of s.x || []) delete V[k]; if (s.n) N = s.n; if (s.c) calls = s.c;
    for (const k in V) if (!order.includes(k)) order.push(k);
    const W = [], small = [], line = {}, skip = new Set(hide), H = { ...s.h }, Wr = s.w || {}, num = k => (typeof V[k] === 'number' ? V[k] : /^-?\d+$/.test(k ?? '') ? +k : null), val = k => un(V[k]);
    for (const k in loop) if (!H[k] && k in V) H[k] = [[loop[k]]];
    const wrote = (k, h) => (Wr[k] ? Wr[k].some(x => x.join() === h.join()) : !(k in idx) && !(k in grids));
    const marks = new Set((P.mark || []).flatMap(r => { const m = V[r[0]]; if (!m) return []; if (Array.isArray(m)) return m.map((x, i) => (x === true || (r[1] && x !== +r[1]) ? String(i) : null)).filter(Boolean); return (m.$s || (m.$d || []).map(x => x[0]) || []).map(x => String(Array.isArray(x) ? x.join(',') : isNode(x) ? 'n' + x.$n : x)); }));
    const cur = new Set((P.cur || []).map(r => V[r[0]]).filter(x => x !== undefined && x !== null).map(x => String(Array.isArray(x) ? x.join(',') : isNode(x) ? 'n' + x.$n : x)));
    const box = (k, v) => { for (const r of P.graph || []) if (r[0] === k) skip.add(k); };
    // --- graphs from a list of pairs
    for (const r of P.graph || []) {
      const e = V[r[0]]; skip.add(r[0]); if (!e) continue; const o = r.slice(2), nn = typeof V[r[1]] === 'number' ? V[r[1]] : null; let E, ids;
      if (o.includes('adj')) { const L = e.$d ? e.$d.map(([a, b]) => [a, un(b)]) : e.map((b, i) => [i, un(b)]); E = L.flatMap(([a, b]) => b.map(x => [a, ...(Array.isArray(x) ? x : [x])])); if (!o.includes('dir')) E = E.filter(([a, b], i) => !E.slice(0, i).some(z => z[0] === b && z[1] === a)); ids = L.map(x => x[0]); }
      else E = (e.$s || e).map(x => [...x]);
      if (o.includes('rev')) E = E.map(([a, b, ...c]) => [b, a, ...c]);
      const all = [...new Set([...(ids || []), ...(nn !== null ? Array.from({ length: nn }, (_, i) => i + (o.includes('from1') ? 1 : 0)) : []), ...E.flatMap(x => x.slice(0, 2))])]; if (!gpos || all.some(k => !gpos[k])) gpos = placeGraph(all, E);
      const st = {}; all.forEach(k => { if (marks.has(String(k))) st[k] = 'done'; if (cur.has(String(k))) st[k] = 'cur'; }); const c2 = (P.to || []).map(x => V[x[0]]).find(x => x !== undefined); if (c2 !== undefined && !cur.has(String(c2)) && gpos[c2]) st[c2] = 'cmp';
      const est = {}; if (c2 !== undefined) for (const c of cur) { est[`${c}-${c2}`] = 'cur'; est[`${c2}-${c}`] = 'cur'; }
      const bn = (P.badge || [])[0], bv = bn && V[bn[0]]; let badge; if (bv) { badge = {}; (bv.$d || bv.map((x, i) => [i, x])).forEach(([k, x]) => { if (gpos[k]) badge[k] = cell(x, N); }); skip.add(bn[0]); }
      W.push({ t: 'graph', label: o.includes('name') ? r[0] : '', nodes: all.map(k => ({ k, x: gpos[k][0], y: gpos[k][1] })), edges: E.map(x => (o.includes('w') ? x.slice(0, 3) : x.slice(0, 2))), dir: o.includes('dir'), st, est, badge, h: all.length > 7 ? 270 : 220 });
    }
    // --- nodes
    if (N.length) {
      const ptr = {}, st = {}; for (const k of order) if (k in V && isNode(V[k]) && !hide.has(k)) ptr[k] = V[k].$n;
      marks.forEach(m => { if (m[0] === 'n') st[+m.slice(1)] = 'done'; }); for (const k of order) if (k in V && V[k] && (V[k].$q || V[k].$s || (stacks.has(k) && Array.isArray(V[k])))) un(V[k]).flat().forEach(x => { if (isNode(x)) { st[x.$n] = V[k].$s ? 'done' : 'cmp'; } });
      if (Array.isArray(N[0][1])) {
        const E = N.flatMap((n, i) => n[1].map(j => [i, j])).filter(([a, b], i, L) => !L.slice(0, i).some(z => z[0] === b && z[1] === a)), ids = N.map((_, i) => i); gpos = placeGraph(ids, E);
        Object.values(ptr).forEach(i => (st[i] = 'cur')); W.push({ t: 'graph', label: '', nodes: ids.map(i => ({ k: i, v: cell(N[i][0], N), x: gpos[i][0], y: gpos[i][1] })), edges: E, st, ptr, h: N.length > 5 ? 290 : 240 });
      } else if (isTree) {
        const T = treeNodes(N); Object.entries(ptr).forEach(([k, i]) => { if (!['root', 'p', 'q', 'sub'].includes(k)) st[i] = 'cur'; else if (!st[i]) st[i] = k === 'root' ? st[i] : 'hit'; }); const p2 = { ...ptr }; if (Object.keys(ptr).length > 1 && T.length > 3) delete p2.root; W.push({ t: 'tree', label: '', nodes: T, st, ptr: p2 });
      } else { Object.entries(ptr).forEach(([k, i]) => { if (!['head', 'dummy', 'a', 'b', 'list1', 'list2', 'l1', 'l2'].includes(k)) st[i] = 'cur'; }); W.push({ t: 'll', label: '', nodes: N.map((n, i) => ({ k: i, v: cell(n[0], N), next: n[1], rand: n.length > 2 ? n[2] : undefined, r: listPos[i][0], c: listPos[i][1] })), st, ptr }); }
    }
    for (const r of P.trie || []) { skip.add(r[0]); if (!V[r[0]]) continue; const T = trieNodes(V[r[0]]), st = {}; T.forEach(n => n.end && (st[n.k] = 'done')); const path = (P.path || []).map(p => V[p[0]]).find(x => typeof x === 'string'); if (path) { let k = ''; for (const c of path) { k += '/' + c; if (T.some(n => n.k === k)) st[k] = 'cur'; } } for (const k in V) if (V[k] && V[k].$p) for (const w of [V[k].$p].flat()) { const key = w === '/' ? '' : w; if (w && T.some(n => n.k === key)) st[key] = 'cur'; } W.push({ t: 'tree', label: r[0], nodes: T, st }); }
    for (const r of P.forest || []) { const L = V[r[0]]; if (!L) continue; const A = L.$d ? L.$d : L.map((x, i) => [i, x]), kids = new Map(), out = []; let x = 0; A.forEach(([a, b]) => { if (a !== b && b !== null && !(typeof b === 'number' && b < 0)) { if (!kids.has(b)) kids.set(b, []); kids.get(b).push(a); } }); const go = (k, y, p, d) => { if (d > 30) return; const a = x, c = kids.get(k) || []; c.forEach(z => go(z, y + 1, k, d + 1)); out.push({ k, v: cell(k, N), x: c.length ? (a + x - 1) / 2 : x++, y, p }); }; A.forEach(([a, b]) => { if (a === b || b === null || (typeof b === 'number' && b < 0)) go(a, 0, undefined, 0); }); const st = {}; cur.forEach(k => (st[k] = 'cur')); if (out.length) W.push({ t: 'tree', label: 'who belongs together', nodes: out, st }); }
    for (const r of P.spans || []) { const L = V[r[0]]; if (!L || !L.length || !L.every(x => Array.isArray(x) && x.length >= 2)) continue; skip.add(r[0]); const st = {}; (H[r[0]] || []).forEach(h => isInt(h[0]) && (st[(h[0] + L.length) % L.length] = 'cur')); W.push({ t: 'spans', label: r[0], v: L.map(x => x.slice(0, 2)), st }); }
    if (bitsOf.length && nbits <= 12) { const L = bitsOf.filter(k => typeof V[k] === 'number' && V[k] >= 0); if (L.length) { const B = L.map(k => [...V[k].toString(2).padStart(nbits, '0')].map(Number)), st = {}; B.forEach((r, i) => r.forEach((x, j) => x && (st[`${i},${j}`] = 'hit'))); W.push({ t: 'grid', label: 'lights: 1 is on, 0 is off', v: B, st, rowh: L.map(k => `${k} = ${V[k]}`), colh: B[0].map((_, j) => 2 ** (nbits - 1 - j)), size: 36 }); } }
    for (const r of P.range || []) { const a = V[r[0]], b = V[r[1]], m = V[r[2]]; if (typeof a !== 'number' || typeof b !== 'number') continue; ends.lo = Math.min(ends.lo ?? a, a); ends.hi = Math.max(ends.hi ?? b, b); W.push({ t: 'range', label: 'the answer is somewhere in the bright part', lo: ends.lo, hi: ends.hi, a, b: Math.max(a, b), m: typeof m === 'number' ? m : undefined, names: [r[0], r[1]] }); }
    for (const r of P.queens || []) { const L = V[r[0]], n = V[r[1]]; if (!Array.isArray(L) || !isInt(n) || n > 8) continue; skip.add(r[0]); const st = {}, B = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (L[i] === j ? '♛' : ''))); L.forEach((c, i) => (st[`${i},${c}`] = 'hit')); const c = V.c; if (isInt(V.r) && V.r < n && isInt(c) && L.length === V.r) { const at = L.findIndex((k, i) => k === c || Math.abs(c - k) === V.r - i); st[`${V.r},${c}`] = at < 0 ? 'cur' : 'bad'; if (at >= 0) st[`${at},${L[at]}`] = 'cmp'; } W.push({ t: 'grid', label: 'board', v: B, st, size: 42 }); }
    // --- the other values
    for (const k of order) {
      if (!(k in V) || skip.has(k) || (V[k] && V[k].$p)) continue; const raw = V[k], v = un(raw);
      if (isNode(raw)) { line[k] = txt(raw, N); continue; }
      const changed = k in before && before[k] !== raw && s.v && k in s.v;
      const hs = (H[k] || []).filter(h => h.length === 1 && isInt(h[0])), pos = hs.map(h => h[0]), st = {};
      if (asText.has(k)) { line[k] = txt(raw, N); continue; }
      const tb = (P.table || []).find(r => r[0] === k);
      if (Array.isArray(v) && v.length && v.every(x => Array.isArray(x) && x.length === v[0].length && x.every(flat)) && v[0].length && (k in grids || tb) && v[0].length <= 14 && v.length <= 14) {
        (H[k] || []).forEach(h => { if (h.length === 2) st[`${(h[0] + v.length) % v.length},${(h[1] + v[0].length) % v[0].length}`] = s.v && k in s.v ? (wrote(k, h) ? 'move' : 'cmp') : 'cur'; else if (h.length === 1 && isInt(h[0])) v[0].forEach((_, j) => (st[`${h[0]},${j}`] = 'cmp')); });
        const c = (P.cell || []).filter(r => r[0] === k).concat(grids[k] ? [[k, ...grids[k]]] : []).filter(r => num(r[1]) !== null && num(r[2]) !== null).sort((a, b) => Math.max(when[b[1]] || 0, when[b[2]] || 0) - Math.max(when[a[1]] || 0, when[a[2]] || 0))[0] || [k], r0 = num(c[1]), c0 = num(c[2]); marks.forEach(m => { if (/^\d+,\d+$/.test(m) && !st[m]) st[m] = 'done'; }); cur.forEach(m => { if (/^\d+,\d+$/.test(m)) st[m] = 'cur'; }); if (r0 !== null && c0 !== null && !st[`${r0},${c0}`]) st[`${r0},${c0}`] = 'cur';
        for (const q0 of queues) (un(V[q0]) || []).forEach(x => { if (Array.isArray(x) && x.length >= 2 && isInt(x[0]) && isInt(x[1]) && !st[`${x[0]},${x[1]}`]) st[`${x[0]},${x[1]}`] = 'cmp'; });
        const head = (a, n) => { const t = V[a]; if (t === undefined) return null; const L = typeof t === 'string' ? [...t] : t.map(x => cell(x, N)); return L.length < n ? [...Array(n - L.length).fill('–'), ...L] : L; };
        W.push({ t: 'grid', label: k, v: v.map(r => r.map(x => cell(x, N))), st, rowh: tb ? head(tb[1], v.length) : undefined, colh: tb ? head(tb[2], v[0].length) : undefined, size: v.length > 7 ? 34 : 42 }); continue;
      }
      if (typeof raw === 'string' && (k in idx || iter.has(k)) && raw.length > 1 && raw.length <= 22 || Array.isArray(v) && !('$s' in Object(raw)) && v.every(x => flat(x) || (Array.isArray(x) && x.length <= 3 && x.every(flat))) && v.length <= 26) {
        const L = typeof raw === 'string' ? [...raw] : v.map(x => (Array.isArray(x) ? txt(x, N) : cell(x, N))), n = L.length, wideItems = L.some(x => String(x).length > 5 && Math.abs(x) !== Infinity);
        if (!n && !(k in before) && !stacks.has(k) && !queues.has(k) && order.indexOf(k) < (q.names || []).length) { line[k] = txt(raw, N); continue; }
        pos.forEach(i => { const j = i < 0 ? i + n : i; if (j >= 0 && j < n) st[j] = changed ? (wrote(k, [i]) || loop[k] === undefined && !(k in Wr) ? 'move' : 'cmp') : 'cur'; }); if (marks.size && typeof raw !== 'string' && idx[k]) void 0;
        if (changed && Array.isArray(un(before[k])) && !pos.length) { const o = un(before[k]); L.forEach((x, i) => { if (JSON.stringify(o[i]) !== JSON.stringify(v[i])) st[i] = 'move'; }); }
        if (heaps.has(k) && n && n <= 15) { const nd = L.map((x, i) => ({ k: i, v: x })); nd.forEach((a, i) => { a.l = nd[2 * i + 1]; a.r = nd[2 * i + 2]; }); let x = 0; const out = []; (function go(a, y, p) { if (!a) return; go(a.l, y + 1, a.k); out.push({ k: a.k, v: a.v, x: x++, y, p }); go(a.r, y + 1, a.k); })(nd[0], 0, undefined); small.push({ t: 'tree', label: k === 'heap' ? 'heap (smallest on top)' : `${k} (heap: smallest on top)`, nodes: out, st: { 0: 'cmp' }, box: wideItems }); continue; }
        if (stacks.has(k)) { small.push({ t: 'stack', label: /pile|stack/.test(k) ? `${k} (a pile)` : `${k} (pile)`, v: L, st }); continue; }
        if (queues.has(k)) { small.push({ t: 'rowq', label: k === 'line' ? 'line (out on the left, in on the right)' : `${k} (line: out on the left, in on the right)`, v: L }); continue; }
        if (wideItems && n) { small.push({ t: 'rows', label: k, v: L.map(x => ({ s: x })).map(x => x.s), st }); continue; }
        const ptr = {}; for (const p of idx[k] || []) { const i = num(p); if (i !== null && i >= -1 && i <= n) ptr[p] = i; } for (const r of P.ptr || []) if (r[0] === k) { const i = num(r[1]); if (i !== null && i >= -1 && i <= n) ptr[r[1]] = i; }
        const w = (P.win || []).find(r => r[0] === k), o = { t: (P.bars || []).some(r => r[0] === k) && L.every(x => typeof x === 'number' && x >= 0) && n ? 'bars' : 'arr', label: k, v: L, st, ptr };
        if (w) { const a = num(w[1]), b = num(w[2]); if (a !== null && b !== null && b >= a && b < n) o.win = [a, b]; }
        if (n) W.push(o); else small.push({ t: 'chips', label: k, e: [], empty: 'empty' }); continue;
      }
      if (raw && raw.$d && raw.$d.length <= 14) { const ks = (H[k] || []).map(h => txt(h[0], N)), L = raw.$d; if (L.some(([, b]) => txt(b, N).length > 16)) small.push({ t: 'rows', label: k, keys: L.map(([a]) => cell(a, N)), v: L.map(([, b]) => txt(b, N)), st: Object.fromEntries(L.map(([a], i) => [i, ks.includes(txt(a, N)) ? 'cur' : ''])) }); else small.push({ t: 'chips', label: k, e: L.map(([a, b]) => [cell(a, N), cell(b, N)]), st: Object.fromEntries(L.map(([a]) => [cell(a, N), ks.includes(txt(a, N)) ? (changed ? 'hit' : 'cur') : ''])), empty: 'empty' }); continue; }
      if (raw && raw.$s && raw.$s.length <= 20) { const o = before[k] && before[k].$s ? before[k].$s.map(x => txt(x, N)) : []; small.push({ t: 'chips', label: k, e: raw.$s.map(x => [cell(x, N)]), st: Object.fromEntries(raw.$s.map(x => [cell(x, N), changed && !o.includes(txt(x, N)) ? 'hit' : ''])), empty: 'empty' }); continue; }
      if (Array.isArray(v) && v.length && v.length <= 12 && v.every(x => Array.isArray(x) || (x && typeof x === 'object'))) { pos.forEach(i => (st[i < 0 ? i + v.length : i] = 'cur')); small.push({ t: 'rows', label: k, v: v.map(x => txt(x, N)), st }); continue; }
      line[k] = typeof raw === 'number' || raw === null || typeof raw === 'boolean' || typeof raw === 'string' ? txt(raw, N) : txt(raw, N);
    }
    if (calls.length > 1) small.push({ t: 'calls', label: 'open calls', v: calls });
    if (!W.length && !small.length) { const L = Object.entries(line).filter(([k]) => typeof V[k] === 'number' || typeof V[k] === 'string'); W.push({ t: 'vars', v: L, was: before, now: V }); }
    F.push({ line: s.l, note: s.s, w: [...W.slice(0, 5), ...small.slice(0, 5)], vars: line, y: s.y });
  }
  return F;
}
