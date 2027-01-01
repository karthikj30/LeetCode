// Prints the frames of all animations as JSON, for tests/check_animations.py
import { VIZ } from '../public/js/viz/all.js';
import { randomSet, parse, show } from '../public/js/input.js';
const N = +process.argv[2] || 20, out = [];
const J = (k, v) => (v === Infinity ? 'INF' : v instanceof Map ? Object.fromEntries(v) : v);
for (const v of VIZ) {
  const cases = [v.input.map(d => structuredClone(d.def))];
  for (let i = 0; i < N; i++) cases.push(randomSet(v));
  for (const c of cases) {
    c.forEach((x, i) => { if (JSON.stringify(parse(v.input[i], show(v.input[i], x))) !== JSON.stringify(x)) throw new Error('parse/show ' + v.id + JSON.stringify(x)); });
    const before = JSON.stringify(c), fr = [], notes = [];
    const r = v.run(c, (line, note, w, vars) => { fr.push([line, vars || {}]); notes.push([note, JSON.stringify(w).length]); });
    if (JSON.stringify(c) !== before) throw new Error('input changed: ' + v.id);
    out.push({ id: v.id, py: v.py || '', ret: v.ret || '', code: v.code.map(l => l[0]).join('\n'), args: c, frames: fr, notes, result: r });
  }
}
process.stdout.write(JSON.stringify(out, J));
