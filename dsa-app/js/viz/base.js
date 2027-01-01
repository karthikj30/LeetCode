// Shared helpers for all animations.
export const VIZ = [];
// Every code line is written as:  python code ## the same in easy words
export function V(id, topic, name, o) {
  const code = o.code.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n').map(l => { const [a, b] = l.split(/\s*## ?/); return [a.replace(/\s+$/, ''), b || '']; });
  VIZ.push({ ...o, id, topic, name, code });
}
export const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
// mk({cur: 2, done: [0, 1]}) -> {0: 'done', 1: 'done', 2: 'cur'}. Names on the left win over names on the right.
export function mk(o) { const r = {}; for (const [s, L] of Object.entries(o).reverse()) for (const i of Array.isArray(L) ? L : [L]) if (i !== null && i !== undefined) r[i] = s; return r; }
export const A = (label, v, o = {}) => ({ t: 'arr', label, v: [...v], ...o });
export const B = (label, v, o = {}) => ({ t: 'bars', label, v: [...v], ...o });
export const L = (label, v, next, o = {}) => ({ t: 'list', label, v: [...v], next: [...next], ...o });
export const D = (label, e, o = {}) => ({ t: 'chips', label, e: Array.isArray(e) ? e.map(x => (Array.isArray(x) ? [...x] : [x])) : Object.entries(e), ...o });
export const S = (label, v, o = {}) => ({ t: 'stack', label, v: [...v], ...o });
export const G = (label, v, o = {}) => ({ t: 'grid', label, v: v.map(r => [...r]), ...o });
export const T = s => ({ t: 'big', html: s });
export const ints = (k, label, def, o = {}) => ({ k, label, type: 'ints', def, min: 0, max: 99, n: [1, 9], ...o });
export const int = (k, label, def, min, max) => ({ k, label, type: 'int', def, min, max });
export const word = (k, label, def, o = {}) => ({ k, label, type: 'word', def, n: [1, 10], re: '^[a-z]+$', say: 'small letters only', ...o });
// Tree: {k, v, l, r}. Gives every node a place: x = order from left to right, y = level.
export function lay(root) {
  const nodes = []; let x = 0;
  (function go(n, y, p) { if (!n) return; go(n.l, y + 1, n.k); nodes.push({ k: n.k, v: n.v, x: x++, y, p }); go(n.r, y + 1, n.k); })(root, 0, undefined);
  return nodes;
}
export const Tr = (label, root, o = {}) => ({ t: 'tree', label, nodes: lay(root), ...o });
// A list in level order -> a tree without holes.
export const full = a => { const N = a.map((v, i) => ({ k: i, v })); N.forEach((n, i) => { n.l = N[2 * i + 1]; n.r = N[2 * i + 2]; }); return N[0]; };
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
