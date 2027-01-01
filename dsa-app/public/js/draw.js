// Draws one step of an animation. A step is a list of "widgets" (plain objects).
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Show a value the way Python prints it.
export function py(v, inner) {
  if (v === null || v === undefined) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (v === Infinity) return '∞';
  if (Array.isArray(v)) return '[' + v.map(x => py(x, 1)).join(', ') + ']';
  if (typeof v === 'object') return '{' + Object.entries(v).map(([k, x]) => `${k}: ${py(x, 1)}`).join(', ') + '}';
  if (typeof v === 'string') return `"${v}"`;
  return String(v);
}

const say = v => (v === null || v === undefined ? '' : v === Infinity ? '∞' : typeof v === 'string' ? v : py(v));
const fit = (s, w, max) => Math.max(9, Math.min(max, (w * 1.55) / Math.max(1, String(s).length)));
const cls = (st, i) => (st && st[i] ? ' s-' + st[i] : '');
const svg = (w, h, body, extra = '') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>`;

// Every piece has a name (data-k). morph() finds it again in the next picture, so it slides to its new place.
const at = (k, x, y, c, body) => `<g class="${c}" data-k="${esc(k)}" style="transform:translate(${+x.toFixed(1)}px,${+y.toFixed(1)}px)">${body}</g>`;
const inKeyOrder = L => L.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(x => x[1]).join('');
const fx = (o, i) => (o.fx && o.fx[i] ? ' ' + o.fx[i] : '');

// Pointer names (left, right, i ...) with a small arrow. Names that would touch go one row lower.
function pointers(ptr, xOf, y, up, lim) {
  const L = Object.entries(ptr || {}).filter(([, i]) => i !== null && i !== undefined && xOf(i) !== null).map(([s, i]) => ({ s, x: xOf(+i) })).sort((a, b) => a.x - b.x), ends = [], out = []; let rows = 0;
  for (const p of L) {
    const w = p.s.length * 7.6 + 8, x = lim ? Math.max(lim[0] + w / 2, Math.min(lim[1] - w / 2, p.x)) : p.x; let r = 0;
    while (ends[r] !== undefined && ends[r] > x - w / 2) r++;
    ends[r] = x + w / 2; rows = Math.max(rows, r + 1);
    out.push([p.s, at('p ' + p.s, p.x, y, 'pt', `<path class="ptr" d="${up ? 'M-5 -8h10l-5 7z' : 'M-5 8h10l-5 -7z'}"/><text class="pn" x="${(x - p.x).toFixed(1)}" y="${up ? -12 - r * 16 : 22 + r * 16}">${esc(p.s)}</text>`)]);
  }
  return { out: inKeyOrder(out), h: rows ? 26 + (rows - 1) * 16 : 0 };
}
// A name on a node of a tree or a graph.
function flags(ptr, pos, r) {
  const n = {}, out = [];
  for (const [s, k] of Object.entries(ptr || {})) { const p = pos(k); if (!p) continue; const i = (n[k] = (n[k] || 0) + 1) - 1, w = s.length * 7.2 + 10; out.push([s, at('p ' + s, p[0], p[1] - r - 9 - i * 17, 'pt fl', `<rect x="${-w / 2}" y="-8" width="${w}" height="16" rx="8"/><text x="0" y="0.5">${esc(s)}</text>`)]); }
  return inKeyOrder(out);
}
const room = ptr => { const n = {}; for (const k of Object.values(ptr || {})) if (k !== null && k !== undefined) n[k] = (n[k] || 0) + 1; return Math.max(0, ...Object.values(n)) * 17; };

const W = {
  arr(o, width) {
    const n = Math.max(1, o.v.length), gaps = o.gap || [], g = 10;
    const c = Math.min(o.size || 54, Math.floor((width - 12 - gaps.length * g) / n));
    const xs = i => 6 + i * c + gaps.filter(k => k < i).length * g;
    const top = o.noidx ? 4 : 18, w = 12 + n * c + gaps.length * g;
    let b = ''; const P = [], h = c - 3;
    o.v.forEach((v, i) => {
      const s = say(v);
      if (!o.noidx) b += `<text class="ix" x="${xs(i) + c / 2}" y="12">${o.names ? esc(o.names[i]) : i}</text>`;
      const k = o.key ? o.key[i] : i; P.push([k, at(k, xs(i) + c / 2, top + h / 2, 'c' + cls(o.st, i), `<g class="in${fx(o, i)}"><rect x="${-h / 2}" y="${-h / 2}" width="${h}" height="${h}" rx="${Math.min(9, c / 5)}"/><text font-size="${fit(s, c - 8, c * 0.42)}">${esc(s)}</text></g>`)]);
    });
    b += inKeyOrder(P);
    if (o.win && o.win[1] >= o.win[0]) b += `<rect class="win" x="${xs(o.win[0]) - 2}" y="${top - 3.5}" width="${xs(o.win[1]) + c - xs(o.win[0]) + 4}" height="${c + 4}" rx="9"/>`;
    const pad = o.ptr && Object.values(o.ptr).some(i => i === -1 || i === o.v.length) ? 26 : 8;
    const p = pointers(o.ptr, i => (i >= -1 && i <= o.v.length ? xs(i) + c / 2 : null), top + c + 1, false, [-pad, w + pad]);
    return `<svg width="${w + pad * 2}" height="${top + c + 4 + p.h}" viewBox="${-pad} 0 ${w + pad * 2} ${top + c + 4 + p.h}">${b}${p.out}</svg>`;
  },
  bars(o, width) {
    const n = o.v.length, c = Math.min(50, Math.floor((width - 16) / n)), H = o.h || 130, max = Math.max(1, ...o.v), hh = v => Math.max(3, (v / max) * (H - 24));
    const w = n * c + 16, x = i => 8 + i * c;
    let b = ''; const P = [];
    if (o.water) { const [l, r, lev] = o.water; b += `<rect class="water" x="${x(l) + c / 2}" y="${H - hh(lev)}" width="${(r - l) * c}" height="${hh(lev)}"/>`; }
    o.v.forEach((v, i) => {
      const k = o.key ? o.key[i] : i; b += `<text class="ix" x="${x(i) + c / 2}" y="${H + 14}">${i}</text>`;
      P.push([k, at(k, x(i) + c / 2, H, 'c b' + cls(o.st, i), `<g class="in${fx(o, i)}"><rect x="${-(c - 6) / 2}" y="${-hh(v)}" width="${c - 6}" height="${hh(v)}" rx="4"/><text class="bv" x="0" y="${-hh(v) - 9}">${esc(v)}</text></g>`)]);
    });
    b += inKeyOrder(P);
    const p = pointers(o.ptr, i => (i >= 0 && i < n ? x(i) + c / 2 : null), H + 18, false, [0, w]);
    return svg(w, H + 20 + p.h, b + p.out);
  },
  list(o, width) {
    const n = Math.max(1, o.v.length), c = Math.max(24, Math.min(50, (width - 80) / (n * 1.6 - 0.6))), g = c * 0.6, x = i => 40 + i * (c + g), T = 46, mid = T + c / 2;
    const w = 80 + n * c + (n - 1) * g;
    let b = '', low = T + c + 6;
    o.v.forEach((v, i) => {
      const t = o.next[i];
      if (t === i + 1) b += `<path class="ar${cls(o.est, i)}" marker-end="url(#ah)" d="M${x(i) + c} ${mid}h${g - 7}"/>`;
      else if (t === i - 1) b += `<path class="ar${cls(o.est, i)}" marker-end="url(#ah)" d="M${x(i)} ${mid}h${-(g - 7)}"/>`;
      else if (t === null || t === undefined) {
        if (i === 0 && n > 1) b += `<text class="none" x="${x(i) - 20}" y="${mid + 4}">None</text>`;
        else if (i === n - 1) b += `<text class="none" x="${x(i) + c + 20}" y="${mid + 4}">None</text>`;
        else { b += `<text class="none" x="${x(i) + c / 2}" y="${T + c + 14}">None</text>`; low = Math.max(low, T + c + 12); }
      } else {
        const a = x(i) + c / 2, z = x(t) + c / 2, d = 26 + Math.abs(t - i) * 5;
        b += `<path class="ar${cls(o.est, i)}" marker-end="url(#ah)" d="M${a} ${T + c}C${a} ${T + c + d} ${z} ${T + c + d} ${z} ${T + c + 8}"/>`;
        low = Math.max(low, T + c + d);
      }
      b += `<g class="c${cls(o.st, i)}"><rect x="${x(i)}" y="${T}" width="${c}" height="${c}" rx="${c / 2.6}"/><text x="${x(i) + c / 2}" y="${mid + 1}" font-size="${fit(v, c - 8, c * 0.42)}">${esc(say(v))}</text></g>`;
    });
    const p = pointers(o.ptr, i => (i >= 0 && i < n ? x(i) + c / 2 : i === n ? x(n - 1) + c + 22 : i === -1 ? x(0) - 20 : null), T - 2, true, [0, w]);
    return svg(w, low + 10, b + p.out);
  },
  tree(o, width) {
    if (!o.nodes.length) return svg(Math.min(width, 160), 50, '<text class="none" x="80" y="28">empty tree</text>');
    const cols = Math.max(...o.nodes.map(n => n.x)) + 1, deep = Math.max(...o.nodes.map(n => n.y)) + 1;
    const step = Math.min(54, (width - 16) / cols), r = Math.max(12, Math.min(21, step * 0.62)), gy = o.gy || 58, w = cols * step + 16, up = (o.badge ? 10 : 0) + room(o.ptr), N = [];
    const X = n => 8 + step * (n.x + 0.5), Y = n => r + 6 + n.y * gy + up, by = Object.fromEntries(o.nodes.map(n => [n.k, n]));
    let b = '';
    for (const n of o.nodes) if (n.p !== undefined && by[n.p]) b += `<line class="ed${cls(o.est, n.k)}" x1="${X(by[n.p])}" y1="${Y(by[n.p])}" x2="${X(n)}" y2="${Y(n)}"/>` + (n.e !== undefined ? `<text class="ew" x="${(X(by[n.p]) + X(n)) / 2 + (n.x > by[n.p].x ? 9 : -9)}" y="${(Y(by[n.p]) + Y(n)) / 2}">${esc(n.e)}</text>` : '');
    for (const n of o.nodes) {
      const s = say(n.v);
      N.push([String(n.k), at(n.k, X(n), Y(n), 'c' + cls(o.st, n.k), `<g class="in">${o.box ? `<rect x="${-Math.min(step * 0.49, 26)}" y="-14" width="${Math.min(step * 0.98, 52)}" height="28" rx="7"/>` : `<circle r="${r}"/>`}<text y="1" font-size="${fit(s, o.box ? step * 0.8 : r * 1.5, 16)}">${esc(s)}</text></g>`)]);
      if (o.badge && o.badge[n.k] !== undefined) b += `<text class="bd" x="${X(n)}" y="${Y(n) - r - 4}">${esc(o.badge[n.k])}</text>`;
    }
    const pos = k => (by[k] ? [X(by[k]), Y(by[k])] : null), g = 34;
    return `<svg width="${w + 2 * g}" height="${(deep - 1) * gy + 2 * r + 14 + up}" viewBox="${-g} 0 ${w + 2 * g} ${(deep - 1) * gy + 2 * r + 14 + up}">${b}${inKeyOrder(N)}${flags(o.ptr, pos, r)}</svg>`;
  },
  graph(o, width) {
    const w = Math.min(width, 420), up = Math.max(0, room(o.ptr) - 4), H = (o.h || 220) + up, r = 19, M = o.badge ? 42 : 30, X = n => M + n.x * (w - 2 * M), Y = n => up + (o.badge ? 38 : 32) + n.y * (H - up - (o.badge ? 66 : 60)), by = Object.fromEntries(o.nodes.map(n => [n.k, n]));
    let b = '';
    for (const [a, z, cost] of o.edges) {
      const A = by[a], B = by[z], dx = X(B) - X(A), dy = Y(B) - Y(A), d = Math.hypot(dx, dy) || 1, key = `${a}-${z}`;
      const both = o.dir && o.edges.some(e => e[0] === z && e[1] === a), off = both ? 6 : 0, ox = (-dy / d) * off, oy = (dx / d) * off;
      b += `<line class="ed${cls(o.est, key)}" ${o.dir ? 'marker-end="url(#ah)"' : ''} x1="${X(A) + (dx / d) * r + ox}" y1="${Y(A) + (dy / d) * r + oy}" x2="${X(B) - (dx / d) * (r + (o.dir ? 7 : 0)) + ox}" y2="${Y(B) - (dy / d) * (r + (o.dir ? 7 : 0)) + oy}"/>`;
      if (cost !== undefined) { const t = Math.min(0.5, Math.max(0.34, (r + 15) / d)), x = X(A) + dx * t + ox, y = Y(A) + dy * t + oy, k = Math.max(11, String(cost).length * 4.6 + 2); b += `<g class="wt"><rect x="${x - k}" y="${y - 9}" width="${2 * k}" height="18" rx="9"/><text x="${x}" y="${y + 1}">${esc(cost)}</text></g>`; }
    }
    for (const n of o.nodes) {
      const t = n.v === undefined ? n.k : say(n.v); b += at(n.k, X(n), Y(n), 'c' + cls(o.st, n.k), `<g class="in"><circle r="${r}"/><text y="1" font-size="${fit(t, r * 1.5, 16)}">${esc(t)}</text></g>`);
      if (o.badge && o.badge[n.k] !== undefined) { const t = say(o.badge[n.k]), k = 8 * t.length + 9, x = X(n) + r - 5 + k / 2, y = Y(n) - r - 4; b += `<g class="bg"><rect x="${x - k / 2}" y="${y - 9}" width="${k}" height="18" rx="9"/><text x="${x}" y="${y + 0.5}">${esc(t)}</text></g>`; }
    }
    return svg(w, H, b + flags(o.ptr, k => (by[k] ? [X(by[k]), Y(by[k])] : null), r));
  },
  // Linked lists: several rows, an arrow can go from any box to any other box.
  ll(o, width) {
    const cols = Math.max(...o.nodes.map(n => n.c)) + 1, rows = Math.max(...o.nodes.map(n => n.r)) + 1, c = Math.max(24, Math.min(46, (width - 62) / (cols * 1.55 - 0.55))), g = c * 0.55, up = 8 + room(o.ptr), RH = c + 30 + up, x = n => 30 + n.c * (c + g), y = n => up + n.r * RH, by = Object.fromEntries(o.nodes.map(n => [n.k, n])), N = []; let b = '', low = 0;
    for (const n of o.nodes) {
      const t = n.next === null ? null : by[n.next], X = x(n), Y = y(n), s = say(n.v), cl = `ar${cls(o.est, n.k)}`; let d;
      if (!t) { if (!o.nodes.some(m => m.r === n.r && m.c === n.c + 1)) b += `<text class="none" x="${X + c + 17}" y="${Y + c / 2 + 4}">None</text>`; else b += `<text class="none" x="${X + c / 2}" y="${Y + c + 13}">None</text>`; }
      else {
        if (t.r === n.r && t.c === n.c + 1) d = `M${X + c} ${Y + c / 2}h${g - 7}`;
        else if (t.r === n.r && t.c === n.c - 1) d = `M${X} ${Y + c / 2}h${-(g - 7)}`;
        else if (t.r === n.r) { const k = 16 + Math.min(26, Math.abs(t.c - n.c) * 5); d = `M${X + c * 0.6} ${Y + c}C${X + c * 0.6} ${Y + c + k} ${x(t) + c * 0.4} ${Y + c + k} ${x(t) + c * 0.4} ${Y + c + 8}`; low = Math.max(low, Y + c + k * 0.75 + 4); }
        else { const dn = t.r > n.r, y1 = dn ? Y + c : Y, y2 = dn ? y(t) - 8 : y(t) + c + 8, m = (y1 + y2) / 2; d = `M${X + c / 2} ${y1}C${X + c / 2} ${m} ${x(t) + c / 2} ${m} ${x(t) + c / 2} ${y2}`; }
        b += `<path class="${cl}" data-k="a${n.k}" marker-end="url(#ah)" d="${d}"/>`;
      }
      if (n.rand !== undefined && n.rand !== null && by[n.rand]) { const z = by[n.rand], k = 24 + Math.abs(z.c - n.c) * 6; b += `<path class="ar rnd" data-k="r${n.k}" marker-end="url(#ah)" d="M${X + c * 0.3} ${Y + c}C${X + c * 0.3} ${Y + c + k} ${x(z) + c * 0.7} ${y(z) + c + k} ${x(z) + c * 0.7} ${y(z) + c + 8}"/>`; low = Math.max(low, Y + c + k * 0.75 + 6); }
      N.push([String(n.k), at(n.k, X + c / 2, Y + c / 2, 'c' + cls(o.st, n.k), `<g class="in"><rect x="${-c / 2}" y="${-c / 2}" width="${c}" height="${c}" rx="${c / 2.6}"/><text y="1" font-size="${fit(s, c - 8, c * 0.42)}">${esc(s)}</text></g>`)]);
    }
    return svg(60 + cols * (c + g) - g + 8, Math.max(low, up + (rows - 1) * RH + c + 18), b + inKeyOrder(N) + flags(o.ptr, k => (by[k] ? [x(by[k]) + c / 2, y(by[k]) + c / 2] : null), c / 2));
  },
  // A waiting line: new ones come in on the right, the first one leaves on the left.
  rowq(o) { return `<div class="line">${o.v.length ? o.v.map((v, i) => `<span class="cell${i ? '' : ' s-cmp'}" data-k="${esc(say(v))}|${o.v.slice(0, i).filter(x => x === v).length}">${esc(say(v))}</span>`).join('') : '<span class="cell empty">empty</span>'}</div>`; },
  // Only numbers and words: one big card for each name.
  vars(o) { return `<div class="bigv">${o.v.map(([k, x]) => `<span class="bvc${o.was[k] !== undefined && o.was[k] !== o.now[k] ? ' new' : ''}" data-k="${esc(k)}"><i>${esc(k)}</i><b>${esc(x)}</b></span>`).join('')}</div>`; },
  calls(o) { const L = o.v.length > 6 ? ['…', ...o.v.slice(-5)] : o.v; return `<div class="calls">${L.map((v, i) => `<span class="call${i === L.length - 1 ? ' s-cur' : ''}" style="--d:${i}">${esc(v)}</span>`).join('')}</div>`; },
  rows(o) { return `<div class="chips col">${o.v.length ? o.v.map((v, i) => `<span class="chip${cls(o.st, i)}">${o.keys ? `<b>${esc(say(o.keys[i]))}</b> <i>→</i> ` : ''}${esc(say(v))}</span>`).join('') : '<span class="chip empty">empty</span>'}</div>`; },
  grid(o, width) {
    const R = o.v.length, C = o.v[0].length, hl = o.rowh ? Math.max(28, Math.max(...o.rowh.map(x => String(x).length)) * 7.4 + 12) : 0, c = Math.min(o.size || 44, Math.floor((width - hl - 8) / C)), ht = o.colh ? 20 : 0;
    let b = '';
    if (o.colh) o.colh.forEach((s, j) => (b += `<text class="ix" x="${hl + 4 + j * c + c / 2}" y="13">${esc(s)}</text>`));
    o.v.forEach((row, i) => {
      if (o.rowh) b += `<text class="ix" x="${hl / 2}" y="${ht + 4 + i * c + c / 2 + 4}">${esc(o.rowh[i])}</text>`;
      row.forEach((v, j) => (b += `<g class="c${cls(o.st, i + ',' + j)}"><g class="in${fx(o, i + ',' + j)}" style="transform-origin:${hl + 4 + j * c + c / 2}px ${ht + 4 + i * c + c / 2}px"><rect x="${hl + 4 + j * c + 1}" y="${ht + 4 + i * c + 1}" width="${c - 2}" height="${c - 2}" rx="5"/><text x="${hl + 4 + j * c + c / 2}" y="${ht + 4 + i * c + c / 2 + 1}" font-size="${fit(say(v), c - 8, c * 0.42)}">${esc(say(v))}</text></g></g>`));
    });
    return svg(hl + 8 + C * c, ht + 8 + R * c, b);
  },
  spans(o, width) {
    const w = Math.min(width, 460), all = o.v.flat(), lo = o.lo ?? Math.min(...all), hi = o.hi ?? Math.max(...all), k = (w - 40) / Math.max(1, hi - lo), x = v => 20 + (v - lo) * k;
    let b = '';
    o.v.forEach(([a, z], i) => (b += `<g class="c${cls(o.st, i)}"><rect x="${x(a)}" y="${4 + i * 27}" width="${Math.max(6, x(z) - x(a))}" height="21" rx="5"/><text x="${(x(a) + x(z)) / 2}" y="${4 + i * 27 + 11.5}" font-size="13">${a}–${z}</text></g>`));
    const y = o.v.length * 27 + 8, every = Math.max(1, Math.ceil((hi - lo) / Math.floor((w - 40) / 22)));
    b += `<line class="ed" x1="12" x2="${w - 12}" y1="${y}" y2="${y}"/>`;
    for (let v = lo; v <= hi; v += every) b += `<text class="ix" x="${x(v)}" y="${y + 15}">${v}</text>`;
    return svg(w, y + 20, b);
  },
  // A number line: the part between a and b is still possible, m is what we try now.
  range(o, width) {
    const w = Math.min(width, 480), k = (w - 60) / Math.max(1e-9, o.hi - o.lo), x = v => 30 + (v - o.lo) * k, f = v => String(Math.round(v * 100) / 100), P = [];
    let b = `<rect class="rgl" x="30" y="40" width="${w - 60}" height="10" rx="5"/><rect class="rga" x="${x(o.a) - 5}" y="38" width="${Math.max(10, x(o.b) - x(o.a) + 10)}" height="14" rx="7"/><text class="ix" x="30" y="92">${f(o.lo)}</text><text class="ix" x="${w - 30}" y="92">${f(o.hi)}</text>`;
    if (o.m !== undefined) P.push(['m', at('m', x(o.m), 45, 'c s-cur', `<g class="in"><circle r="16"/><text y="1" font-size="${fit(f(o.m), 24, 15)}">${f(o.m)}</text></g>`)]);
    const p = pointers({ [`${o.names[0]} = ${f(o.a)}`]: 0, [`${o.names[1]} = ${f(o.b)}`]: 1 }, i => x(i ? o.b : o.a), 56, false, [0, w]);
    return svg(w, 62 + Math.max(36, p.h), b.replace(/y="92"/g, 'y="30"') + p.out.replace(/data-k="p (\S+) =[^"]*"/g, 'data-k="p $1"') + inKeyOrder(P));
  },
  chips(o) {
    if (!o.e.length) return `<div class="chips"><span class="chip empty">${esc(o.empty || 'empty')}</span></div>`;
    return `<div class="chips">${o.e.map(([k, v]) => `<span class="chip${cls(o.st, k)}" data-k="${esc(say(k))}"><b>${esc(say(k))}</b>${v === undefined ? '' : ` <i>→</i> ${esc(say(v))}`}</span>`).join('')}</div>`;
  },
  stack(o) {
    const n = o.v.length;
    return `<div class="stack${o.wide ? ' wide' : ''}">${n ? o.v.map((v, i) => `<span class="cell${cls(o.st, i)}${i === n - 1 ? ' top' : ''}">${esc(say(v))}</span>`).join('') : '<span class="cell empty">empty</span>'}</div>`;
  },
  big(o) { return `<div class="bigt">${o.html || esc(o.s)}</div>`; },
};

export const defs = '<svg width="0" height="0" class="defs" aria-hidden="true"><defs><marker id="ah" viewBox="0 0 8 8" refX="1.5" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="ahp" d="M0 .5L8 4L0 7.5z"/></marker></defs></svg>';

export function draw(widgets, width) {
  return widgets.map(o => `<div class="wd wd-${o.t}" data-k="${esc(o.t + ' ' + (o.label || ''))}">${o.label ? `<div class="wl">${esc(o.label)}</div>` : ''}${W[o.t](o, Math.min(width, o.maxw || 640))}</div>`).join('');
}

// Gives every box of an array a name that it keeps while it moves, and says what happens to it in each step.
export function track(F) {
  let last = {}, no = 0;
  F.forEach((f, q) => {
    const now = {}, seen = {};
    f.w = f.w.map(w => {
      if (!['arr', 'bars', 'grid'].includes(w.t)) return w;
      const id0 = w.t + '|' + (w.label || ''), id = id0 + '|' + (seen[id0] = (seen[id0] || 0) + 1), old = last[id], n = { ...w, fx: {} };
      if (w.t === 'grid') { if (old) w.v.forEach((r, i) => r.forEach((v, j) => { if (old.v[i] && old.v[i].length > j && old.v[i][j] !== v) n.fx[i + ',' + j] = 'chg' + (q % 2); })); now[id] = { v: w.v }; return n; }
      const key = new Array(w.v.length);
      if (!old) w.v.forEach((_, i) => (key[i] = 'e' + String(no++).padStart(5, '0')));
      else {
        const free = new Map(); old.v.forEach((v, i) => { if (i < w.v.length && old.v[i] === w.v[i]) key[i] = old.key[i]; else free.set(i, v); });
        w.v.forEach((v, i) => { if (key[i]) return; let b = -1; for (const [j, x] of free) if (x === v && (b < 0 || Math.abs(j - i) < Math.abs(b - i))) b = j; if (b >= 0) { key[i] = old.key[b]; free.delete(b); if (old.v.length === w.v.length) n.fx[i] = (b < i ? 'hopu' : 'hopd') + (q % 2); } });
        w.v.forEach((_, i) => { if (key[i]) return; if (free.has(i)) { key[i] = old.key[i]; free.delete(i); n.fx[i] = 'chg' + (q % 2); } else key[i] = 'e' + String(no++).padStart(5, '0'); });
      }
      n.key = key; now[id] = { v: w.v, key }; return n;
    });
    last = now;
  });
  return F;
}

// Change the old picture into the new one instead of replacing it, so that things slide and fade.
export function morph(from, to) {
  if (from.nodeType === 3) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
  for (const a of [...from.attributes]) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
  for (const a of to.attributes) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
  const T = [...to.childNodes], K = n => (n.nodeType === 1 ? n.getAttribute('data-k') : null), want = new Set(T.map(K).filter(Boolean));
  for (const f of [...from.childNodes]) { const k = K(f); if (k && !want.has(k)) f.remove(); }
  let f = from.firstChild;
  for (const t of T) {
    const k = K(t);
    if (f && k !== K(f)) {
      // A named piece that is further on: everything before it without a name is old. Otherwise this piece is new.
      let g = f; while (g && K(g) !== k) g = g.nextSibling;
      if (k && g) { while (f !== g) { const n = f.nextSibling; f.remove(); f = n; } }
      else if (K(f)) { from.insertBefore(t, f); continue; }
      else if (k) { from.insertBefore(t, f); continue; }
    }
    if (!f) { from.appendChild(t); continue; }
    const n = f.nextSibling;
    if (f.nodeType !== t.nodeType || f.nodeName !== t.nodeName) from.replaceChild(t, f); else morph(f, t);
    f = n;
  }
  while (f) { const n = f.nextSibling; f.remove(); f = n; }
}

// Colours for Python code.
const KW = /^(def|return|for|in|if|elif|else|while|break|continue|not|and|or|is|None|True|False|class|import|from|lambda|try|except|pass|with|as|raise|nonlocal|global|yield)$/;
export function hl(code) {
  return code.replace(/(#.*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|([A-Za-z_]\w*)|(\d+(?:\.\d+)?)|([&<>])/g, (m, c, s, w, n, x) =>
    c ? `<i class="hc">${esc(c)}</i>` : s ? `<i class="hs">${esc(s)}</i>` : w ? (KW.test(w) ? `<i class="hk">${w}</i>` : /^(print|len|range|max|min|sum|sorted|set|list|dict|int|str|enumerate|abs|all|any|zip|deque|heappush|heappop|float|tuple|input)$/.test(w) ? `<i class="hb">${w}</i>` : w) : n ? `<i class="hn">${n}</i>` : esc(x));
}
