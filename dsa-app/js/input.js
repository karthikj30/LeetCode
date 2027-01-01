// Read, check and invent the numbers that people type into an animation.
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const show = (d, v) => {
  switch (d.type) {
    case 'ints': return v.join(', ');
    case 'words': return v.join(', ');
    case 'map': return v.map(r => r.join('')).join(', ');
    case 'spans': return v.map(s => s.join('-')).join(', ');
    case 'edges': return v.map(([a, b, c]) => `${a}-${b}${c === undefined ? '' : ':' + c}`).join(', ');
    default: return String(v);
  }
};
const parts = t => t.split(/[,;\s]+/).filter(Boolean);
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
export function parse(d, text) {
  const t = String(text).trim(), num = s => { need(/^-?\d+$/.test(s), `"${s}" is not a whole number.`); return +s; };
  if (d.type === 'int') { const v = num(t); need(v >= d.min && v <= d.max, `${d.label}: use a number from ${d.min} to ${d.max}.`); return v; }
  if (d.type === 'word') { need(t.length >= d.n[0] && t.length <= d.n[1], `${d.label}: use ${d.n[0]} to ${d.n[1]} characters.`); need(new RegExp(d.re).test(t), `${d.label}: ${d.say}, please.`); return t; }
  if (d.type === 'ints') {
    let v = parts(t).map(num); need(v.length >= d.n[0] && v.length <= d.n[1], `${d.label}: use ${d.n[0]} to ${d.n[1]} numbers.`);
    v.forEach(x => need(x >= d.min && x <= d.max, `${d.label}: numbers from ${d.min} to ${d.max}, please.`));
    if (d.uniq) need(new Set(v).size === v.length, `${d.label}: use every number only once.`);
    if (d.sort) v = [...v].sort((a, b) => a - b);
    return v;
  }
  if (d.type === 'words') { const v = parts(t); need(v.length >= 1 && v.length <= 5, 'Use 1 to 5 words.'); v.forEach(w => need(/^[a-z]{1,6}$/.test(w), 'Small letters only, up to 6 in a word.')); need(new Set(v).size === v.length, 'Use every word only once.'); return v; }
  if (d.type === 'map') { const v = parts(t).map(r => r.split('').map(Number)); need(v.length >= 1 && v.length <= 6 && v[0].length <= 7, 'Use up to 6 rows and up to 7 places in a row.'); v.forEach(r => need(r.length === v[0].length && r.every(x => x === 0 || x === 1), 'Every row needs the same length, and only 0 and 1.')); return v; }
  if (d.type === 'spans') { const v = parts(t).map(s => { const m = s.match(/^(\d{1,2})-(\d{1,2})$/); need(m && +m[1] < +m[2], `"${s}" does not look like 1-3.`); return [+m[1], +m[2]]; }); need(v.length >= 1 && v.length <= 6, 'Use 1 to 6 times.'); return v; }
  if (d.type === 'edges') {
    const seen = new Set();
    const v = parts(t).map(s => {
      const m = s.match(d.w ? /^(\d)-(\d):(-?\d{1,2})$/ : /^(\d)-(\d)$/); need(m, `"${s}" does not look like ${d.w ? '0-1:4' : '0-1'}.`);
      const [a, b] = [+m[1], +m[2]]; need(a !== b, 'A road needs two different ends.'); need(a <= d.max && b <= d.max, `Use the numbers 0 to ${d.max}.`);
      const k = d.dir ? `${a}-${b}` : [a, b].sort().join('-'); need(!seen.has(k), `${a}-${b} is there twice.`); seen.add(k);
      if (d.w) need(d.neg || +m[3] > 0, 'The length must be bigger than 0.');
      return d.w ? [a, b, +m[3]] : [a, b];
    });
    need(v.length >= 1 && v.length <= 12, 'Use 1 to 12 roads.'); return v;
  }
}
const pick = a => a[R(0, a.length - 1)];
export function random(d) {
  if (d.type === 'int') return R(d.min, Math.min(d.max, Math.max(d.min + 5, Math.ceil(Math.abs(d.def) * 1.6))));
  if (d.type === 'word') { if (d.rnd) return pick(d.rnd); const n = R(Math.max(2, d.n[0]), Math.min(7, d.n[1])), s = 'aabcdeen'; let w = Array.from({ length: n }, () => pick([...s])).join(''); if (Math.random() < 0.4) w = (w.slice(0, n >> 1) + [...w.slice(0, (n + 1) >> 1)].reverse().join('')).slice(0, d.n[1]); return w; }
  if (d.type === 'ints') {
    if (d.rndpairs) { const p = Array.from({ length: 9 }, (_, i) => i + 1).sort(() => Math.random() - 0.5).slice(0, 3); return [p[0], p[1], p[0], p[2], p[1]].sort(() => Math.random() - 0.5); }
    const n = R(Math.max(d.n[0], Math.min(4, d.n[1])), Math.min(d.n[1], Math.max(d.def.length, 5))), hi = Math.min(d.max, Math.max(9, ...d.def)), lo = Math.max(d.min, Math.min(...d.def)), v = [];
    while (v.length < n) { const x = d.rnd0 && v.length && Math.random() < 0.4 ? 0 : R(d.rnd0 ? 1 : lo, d.uniq ? Math.min(d.max, Math.max(hi, n + lo + 2)) : hi); if (!d.uniq || !v.includes(x)) v.push(x); }
    return d.sort ? v.sort((a, b) => a - b) : v;
  }
  if (d.type === 'words') { const W = ['car', 'cat', 'card', 'dog', 'do', 'door', 'sun', 'sum', 'ant', 'an', 'and', 'top', 'to']; return [...new Set(Array.from({ length: 4 }, () => pick(W)))]; }
  if (d.type === 'map') { const c = R(3, 5); return Array.from({ length: R(3, 4) }, () => Array.from({ length: c }, () => (Math.random() < 0.42 ? 1 : 0))); }
  if (d.type === 'spans') return Array.from({ length: R(3, 5) }, () => { const a = R(0, 14); return [a, a + R(1, 5)]; });
  if (d.type === 'edges') { const n = R(4, Math.min(6, d.max + 1)), E = []; const add = (a, b) => { if (a !== b && !E.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) E.push(d.w ? [a, b, d.neg && a < b && Math.random() < 0.3 ? -R(1, 3) : R(1, 9)] : [a, b]); }; for (let i = 1; i < n; i++) add(R(0, i - 1), i); for (let k = 0; k < R(1, 3); k++) { const a = R(0, n - 1), b = R(0, n - 1); d.dir && Math.random() < 0.8 ? add(Math.min(a, b), Math.max(a, b)) : add(a, b); } return E; }
}
// A full set of inputs that fits together.
export function randomSet(v) {
  for (let k = 0; k < 400; k++) {
    const S = v.input.map(random);
    // Make "target" style inputs possible more often.
    v.input.forEach((d, i) => { if (/target/.test(d.k) && Math.random() < 0.75) { const a = S[0]; S[i] = v.input[i].max > 99 && a.length > 1 ? a[R(0, a.length - 2)] + a[a.length - 1] : pick(a); } if (d.k === 'x' && v.input[0].type === 'ints' && v.input.length === 2 && Math.random() < 0.7) S[i] = pick(S[0]); });
    try { S.forEach((x, i) => parse(v.input[i], show(v.input[i], x))); } catch { continue; }
    if (!v.check || !v.check(S)) return S;
  }
  return v.input.map(d => structuredClone(d.def));
}
