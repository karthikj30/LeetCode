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

// Pointer names (left, right, i ...) with a small arrow. Names that would touch go one row lower.
function pointers(ptr, xOf, y, up, lim) {
  const by = {};
  for (const [name, i] of Object.entries(ptr || {})) if (i !== null && i !== undefined && xOf(i) !== null) (by[i] ??= []).push(name);
  const L = Object.entries(by).map(([i, names]) => ({ i, x: xOf(+i), s: names.join(', ') })).sort((a, b) => a.x - b.x);
  const ends = [];
  let out = '', rows = 0;
  for (const p of L) {
    const w = p.s.length * 7.6 + 6;
    let r = 0;
    while (ends[r] !== undefined && ends[r] > p.x - w / 2) r++;
    ends[r] = p.x + w / 2;
    rows = Math.max(rows, r + 1);
    const ty = up ? y - 12 - r * 16 : y + 22 + r * 16;
    const a = up ? `M${p.x - 5} ${y - 8}h10l-5 7z` : `M${p.x - 5} ${y + 8}h10l-5 -7z`;
    out += `<path class="ptr" d="${a}"/><text class="pn" x="${lim ? Math.max(lim[0] + w / 2, Math.min(lim[1] - w / 2, p.x)) : p.x}" y="${ty}">${esc(p.s)}</text>`;
  }
  return { out, h: rows ? 26 + (rows - 1) * 16 : 0 };
}

const W = {
  arr(o, width) {
    const n = Math.max(1, o.v.length), gaps = o.gap || [], g = 10;
    const c = Math.min(o.size || 54, Math.floor((width - 12 - gaps.length * g) / n));
    const xs = i => 6 + i * c + gaps.filter(k => k < i).length * g;
    const top = o.noidx ? 4 : 18, w = 12 + n * c + gaps.length * g;
    let b = '';
    o.v.forEach((v, i) => {
      const s = say(v);
      if (!o.noidx) b += `<text class="ix" x="${xs(i) + c / 2}" y="12">${o.names ? esc(o.names[i]) : i}</text>`;
      b += `<g class="c${cls(o.st, i)}"><rect x="${xs(i) + 1.5}" y="${top}" width="${c - 3}" height="${c - 3}" rx="${Math.min(7, c / 6)}"/><text x="${xs(i) + c / 2}" y="${top + c / 2 - 1}" font-size="${fit(s, c - 8, c * 0.42)}">${esc(s)}</text></g>`;
    });
    if (o.win && o.win[1] >= o.win[0]) b += `<rect class="win" x="${xs(o.win[0]) - 2}" y="${top - 3.5}" width="${xs(o.win[1]) + c - xs(o.win[0]) + 4}" height="${c + 4}" rx="9"/>`;
    const pad = o.ptr && Object.values(o.ptr).some(i => i === -1 || i === o.v.length) ? 26 : 8;
    const p = pointers(o.ptr, i => (i >= -1 && i <= o.v.length ? xs(i) + c / 2 : null), top + c + 1, false, [-pad, w + pad]);
    return `<svg width="${w + pad * 2}" height="${top + c + 4 + p.h}" viewBox="${-pad} 0 ${w + pad * 2} ${top + c + 4 + p.h}">${b}${p.out}</svg>`;
  },
  bars(o, width) {
    const n = o.v.length, c = Math.min(50, Math.floor((width - 16) / n)), H = o.h || 130, max = Math.max(1, ...o.v), hh = v => Math.max(3, (v / max) * (H - 24));
    const w = n * c + 16, x = i => 8 + i * c;
    let b = '';
    if (o.water) { const [l, r, lev] = o.water; b += `<rect class="water" x="${x(l) + c / 2}" y="${H - hh(lev)}" width="${(r - l) * c}" height="${hh(lev)}"/>`; }
    o.v.forEach((v, i) => {
      b += `<g class="c b${cls(o.st, i)}"><rect x="${x(i) + 3}" y="${H - hh(v)}" width="${c - 6}" height="${hh(v)}" rx="3"/></g><text class="bv" x="${x(i) + c / 2}" y="${H - hh(v) - 5}">${esc(v)}</text><text class="ix" x="${x(i) + c / 2}" y="${H + 14}">${i}</text>`;
    });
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
    const step = Math.min(54, (width - 16) / cols), r = Math.max(12, Math.min(21, step * 0.62)), gy = o.gy || 58, w = cols * step + 16;
    const X = n => 8 + step * (n.x + 0.5), Y = n => r + 6 + n.y * gy + (o.badge ? 10 : 0), by = Object.fromEntries(o.nodes.map(n => [n.k, n]));
    let b = '';
    for (const n of o.nodes) if (n.p !== undefined && by[n.p]) b += `<line class="ed${cls(o.est, n.k)}" x1="${X(by[n.p])}" y1="${Y(by[n.p])}" x2="${X(n)}" y2="${Y(n)}"/>` + (n.e !== undefined ? `<text class="ew" x="${(X(by[n.p]) + X(n)) / 2 + (n.x > by[n.p].x ? 9 : -9)}" y="${(Y(by[n.p]) + Y(n)) / 2}">${esc(n.e)}</text>` : '');
    for (const n of o.nodes) {
      const s = say(n.v);
      b += `<g class="c${cls(o.st, n.k)}">${o.box ? `<rect x="${X(n) - Math.min(step * 0.49, 26)}" y="${Y(n) - 14}" width="${Math.min(step * 0.98, 52)}" height="28" rx="7"/>` : `<circle cx="${X(n)}" cy="${Y(n)}" r="${r}"/>`}<text x="${X(n)}" y="${Y(n) + 1}" font-size="${fit(s, o.box ? step * 0.8 : r * 1.5, 16)}">${esc(s)}</text></g>`;
      if (o.badge && o.badge[n.k] !== undefined) b += `<text class="bd" x="${X(n)}" y="${Y(n) - r - 4}">${esc(o.badge[n.k])}</text>`;
    }
    return svg(w, (deep - 1) * gy + 2 * r + 14 + (o.badge ? 10 : 0), b);
  },
  graph(o, width) {
    const w = Math.min(width, 420), H = o.h || 220, r = 19, M = o.badge ? 42 : 30, X = n => M + n.x * (w - 2 * M), Y = n => (o.badge ? 38 : 32) + n.y * (H - (o.badge ? 66 : 60)), by = Object.fromEntries(o.nodes.map(n => [n.k, n]));
    let b = '';
    for (const [a, z, cost] of o.edges) {
      const A = by[a], B = by[z], dx = X(B) - X(A), dy = Y(B) - Y(A), d = Math.hypot(dx, dy) || 1, key = `${a}-${z}`;
      const both = o.dir && o.edges.some(e => e[0] === z && e[1] === a), off = both ? 6 : 0, ox = (-dy / d) * off, oy = (dx / d) * off;
      b += `<line class="ed${cls(o.est, key)}" ${o.dir ? 'marker-end="url(#ah)"' : ''} x1="${X(A) + (dx / d) * r + ox}" y1="${Y(A) + (dy / d) * r + oy}" x2="${X(B) - (dx / d) * (r + (o.dir ? 7 : 0)) + ox}" y2="${Y(B) - (dy / d) * (r + (o.dir ? 7 : 0)) + oy}"/>`;
      if (cost !== undefined) b += `<g class="wt"><circle cx="${X(A) + dx * 0.42 + ox}" cy="${Y(A) + dy * 0.42 + oy}" r="11"/><text x="${X(A) + dx * 0.42 + ox}" y="${Y(A) + dy * 0.42 + oy + 1}">${esc(cost)}</text></g>`;
    }
    for (const n of o.nodes) {
      b += `<g class="c${cls(o.st, n.k)}"><circle cx="${X(n)}" cy="${Y(n)}" r="${r}"/><text x="${X(n)}" y="${Y(n) + 1}" font-size="16">${esc(n.k)}</text></g>`;
      if (o.badge && o.badge[n.k] !== undefined) { const t = say(o.badge[n.k]), k = 8 * t.length + 9, x = X(n) + r - 5 + k / 2, y = Y(n) - r - 4; b += `<g class="bg"><rect x="${x - k / 2}" y="${y - 9}" width="${k}" height="18" rx="9"/><text x="${x}" y="${y + 0.5}">${esc(t)}</text></g>`; }
    }
    return svg(w, H, b);
  },
  grid(o, width) {
    const R = o.v.length, C = o.v[0].length, hl = o.rowh ? (o.rowh.some(x => String(x).length > 3) ? 58 : 28) : 0, c = Math.min(o.size || 44, Math.floor((width - hl - 8) / C)), ht = o.colh ? 20 : 0;
    let b = '';
    if (o.colh) o.colh.forEach((s, j) => (b += `<text class="ix" x="${hl + 4 + j * c + c / 2}" y="13">${esc(s)}</text>`));
    o.v.forEach((row, i) => {
      if (o.rowh) b += `<text class="ix" x="${hl / 2}" y="${ht + 4 + i * c + c / 2 + 4}">${esc(o.rowh[i])}</text>`;
      row.forEach((v, j) => (b += `<g class="c${cls(o.st, i + ',' + j)}"><rect x="${hl + 4 + j * c + 1}" y="${ht + 4 + i * c + 1}" width="${c - 2}" height="${c - 2}" rx="4"/><text x="${hl + 4 + j * c + c / 2}" y="${ht + 4 + i * c + c / 2 + 1}" font-size="${fit(say(v), c - 8, c * 0.42)}">${esc(say(v))}</text></g>`));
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
  chips(o) {
    if (!o.e.length) return `<div class="chips"><span class="chip empty">${esc(o.empty || 'empty')}</span></div>`;
    return `<div class="chips">${o.e.map(([k, v]) => `<span class="chip${cls(o.st, k)}"><b>${esc(say(k))}</b>${v === undefined ? '' : ` <i>→</i> ${esc(say(v))}`}</span>`).join('')}</div>`;
  },
  stack(o) {
    const n = o.v.length;
    return `<div class="stack${o.wide ? ' wide' : ''}">${n ? o.v.map((v, i) => `<span class="cell${cls(o.st, i)}${i === n - 1 ? ' top' : ''}">${esc(say(v))}</span>`).join('') : '<span class="cell empty">empty</span>'}</div>`;
  },
  big(o) { return `<div class="bigt">${o.html || esc(o.s)}</div>`; },
};

export const defs = '<svg width="0" height="0" class="defs" aria-hidden="true"><defs><marker id="ah" viewBox="0 0 8 8" refX="1.5" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="ahp" d="M0 .5L8 4L0 7.5z"/></marker></defs></svg>';

export function draw(widgets, width) {
  return widgets.map(o => `<div class="wd wd-${o.t}">${o.label ? `<div class="wl">${esc(o.label)}</div>` : ''}${W[o.t](o, Math.min(width, o.maxw || 640))}</div>`).join('');
}

// Change the old picture into the new one instead of replacing it, so that things slide and fade.
export function morph(from, to) {
  if (from.nodeType === 3) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
  for (const a of [...from.attributes]) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
  for (const a of to.attributes) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
  const F = [...from.childNodes], T = [...to.childNodes];
  T.forEach((t, i) => {
    const f = F[i];
    if (!f) from.appendChild(t);
    else if (f.nodeType !== t.nodeType || f.nodeName !== t.nodeName) from.replaceChild(t, f);
    else morph(f, t);
  });
  F.slice(T.length).forEach(f => f.remove());
}

// Colours for Python code.
const KW = /^(def|return|for|in|if|elif|else|while|break|continue|not|and|or|is|None|True|False|class|import|from|lambda|try|except|pass|with|as|raise|nonlocal|global|yield)$/;
export function hl(code) {
  return code.replace(/(#.*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|([A-Za-z_]\w*)|(\d+(?:\.\d+)?)|([&<>])/g, (m, c, s, w, n, x) =>
    c ? `<i class="hc">${esc(c)}</i>` : s ? `<i class="hs">${esc(s)}</i>` : w ? (KW.test(w) ? `<i class="hk">${w}</i>` : /^(print|len|range|max|min|sum|sorted|set|list|dict|int|str|enumerate|abs|all|any|zip|deque|heappush|heappop|float|tuple|input)$/.test(w) ? `<i class="hb">${w}</i>` : w) : n ? `<i class="hn">${n}</i>` : esc(x));
}
