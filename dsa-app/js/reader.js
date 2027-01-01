// Shows the four books inside the app, page by page, with working links. Uses PDF.js from Mozilla.
import { esc, data, back, here } from './ui.js';
import { S, save } from './store.js';
export const BOOKS = [null,
  { f: 'PDF_1_Python_Basics_for_DSA', t: 'Python Basics for DSA', p: 95, s: 'Python from zero, with exercises and answers.' },
  { f: 'PDF_2_One_Month_Schedule', t: 'One-Month Schedule', p: 30, s: 'What to do on each of the 30 days.' },
  { f: 'PDF_3_Weekly_Videos_Questions_Memory_Book', t: 'Weekly Videos, Questions and Memory Book', p: 144, s: 'Videos, hints, flashcards and memory tricks for each topic.' },
  { f: 'PDF_4_Master_DSA_Book', t: 'Master DSA Book', p: 214, s: 'Every topic explained, with pictures, code and all 729 questions.' }];
export const url = n => `books/${BOOKS[n].f}.pdf`;
let lib;
async function pdfjs() { if (!lib) { lib = await import('../vendor/pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href; } return lib; }
async function parts(n) {
  if (n === 1) return (await data('python')).map(c => [`${c.n}. ${c.name}`, c.p1]);
  if (n === 2) { const p = (await data('plan')).pages; return [['Week 1', p.w1], ['Week 2', p.w2], ['Week 3', p.w3], ['Week 4', p.w4], ['The month in easy words', p.easy], ['How to use this plan', p.how], ['Table: week 1', p.tab1], ['Table: week 2', p.tab2], ['Table: week 3', p.tab3], ['Table: week 4', p.tab4], ['Table: days 29 and 30', p.tab5], ['The 45 questions', p.qs], ['Self-tests', p.tests], ['Answers', p.ta], ['After month 1', p.after]]; }
  return (await data('topics')).topics.filter(t => t[n === 3 ? 'p3' : 'p4']).map(t => [`${t.n}. ${t.name}`, t[n === 3 ? 'p3' : 'p4']]).sort((a, b) => a[1] - b[1]);
}
export async function books(el) {
  el.innerHTML = `<h1>Your four books</h1><p class="lead">Read them here, or save them on your device.</p><div style="display:grid;gap:26px;margin-top:22px">${[1, 2, 3, 4].map(n => { const b = BOOKS[n], at = S.last?.['b' + n]; return `<section class="bk"><a href="#/book/${n}/${at || 1}" tabindex="-1" aria-hidden="true"><img src="icons/book${n}.webp" alt="" width="224" height="317" loading="lazy"></a><div><h2>${n}. ${b.t}</h2><p>${b.s} <span class="g">${b.p} pages.</span></p><div class="row"><a class="btn sm" href="#/book/${n}/${at || 1}">${at > 1 ? 'Go on at page ' + at : 'Read'}</a><a class="btn alt sm" href="${url(n)}" download>Download</a></div></div></section>`; }).join('')}</div>`;
}
export async function reader(el, n, page) {
  const b = BOOKS[n]; if (!b) { location.replace('#/books'); return; }
  el.innerHTML = `${back('#/books', 'All books')}<h1 style="font-size:1.4rem">${b.t}</h1><div class="rd"><button class="ib pv" aria-label="Page before">‹</button><label><span class="vh">Page</span><input type="text" inputmode="numeric" class="pn"></label><span>of ${b.p}</span><button class="ib nx" aria-label="Next page">›</button><label><span class="vh">Chapter</span><select class="ch"><option value="">Chapters</option></select></label><button class="ib zo" aria-label="Smaller">−</button><button class="ib zi" aria-label="Bigger">+</button><a class="opn" href="${url(n)}" target="_blank" rel="noopener">Open as PDF</a></div><div class="pages"><p class="g ld">Loading the book…</p></div>`;
  const still = here(), $ = s => el.querySelector(s), box = $('.pages'), pn = $('.pn'); let zoom = S.zoom || 1, cur = 1, doc, task, dead = false; pn.value = page;
  parts(n).then(L => { $('.ch').innerHTML += L.map(([t, p]) => `<option value="${p}">${esc(t)}</option>`).join(''); });
  try {
    const P = await pdfjs(); let src = { url: url(n) };
    try { const hit = await caches.match(url(n)); if (hit) src = { data: await hit.arrayBuffer() }; } catch { /* no cache here */ }
    task = P.getDocument({ ...src, isEvalSupported: false }); doc = await task.promise;
  } catch (e) { if (still()) box.innerHTML = `<div class="easy"><p class="big">The book did not open.</p><p>Are you online? You can also <a href="${url(n)}" target="_blank" rel="noopener">open the PDF directly</a>.</p></div>`; console.warn(e); return { destroy() {} }; }
  if (!still() || dead) { task.destroy(); return { destroy() {} }; }
  const RATIO = 841.92 / 594.96, live = new Map();
  box.innerHTML = Array.from({ length: doc.numPages }, (_, i) => `<div class="pg" data-p="${i + 1}"><span>${i + 1}</span></div>`).join('');
  const pgs = [...box.children], W = () => Math.round(Math.max(box.clientWidth, 260) * zoom), size = () => { const w = W(); pgs.forEach(d => { d.style.width = w + 'px'; d.style.height = Math.round(w * RATIO) + 'px'; }); };
  async function paint(d) {
    const p = +d.dataset.p, w = W(), key = w; if (live.get(p) === key) return; live.set(p, key);
    const pg = await doc.getPage(p), v0 = pg.getViewport({ scale: 1 }), dpr = Math.min(window.devicePixelRatio || 1, 2.5), v = pg.getViewport({ scale: (w / v0.width) * dpr }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${p}`);
    await pg.render({ canvasContext: c.getContext('2d'), canvas: c, viewport: v }).promise; if (live.get(p) !== key) return;
    const f = document.createDocumentFragment(); f.append(c);
    for (const a of await pg.getAnnotations()) {
      if (a.subtype !== 'Link') continue; let href = a.url, inside = null; if (!href && a.dest) { const D = typeof a.dest === 'string' ? await doc.getDestination(a.dest) : a.dest; if (D) inside = (await doc.getPageIndex(D[0])) + 1; } if (!href && !inside) continue;
      const [x1, y1, x2, y2] = a.rect, l = document.createElement('a'); l.href = inside ? `#/book/${n}/${inside}` : href; if (href) { l.target = '_blank'; l.rel = 'noopener'; } l.setAttribute('aria-label', inside ? `Go to page ${inside}` : `Link: ${href}`);
      l.style.cssText = `left:${(x1 / v0.width) * 100}%;top:${(1 - y2 / v0.height) * 100}%;width:${((x2 - x1) / v0.width) * 100}%;height:${((y2 - y1) / v0.height) * 100}%`; f.append(l);
    }
    if (live.get(p) === key) d.replaceChildren(f);
  }
  const drop = d => { const p = +d.dataset.p; if (live.has(p)) { live.delete(p); d.innerHTML = `<span>${p}</span>`; } };
  const io = new IntersectionObserver(E => E.forEach(e => (e.isIntersecting ? paint(e.target).catch(x => { live.delete(+e.target.dataset.p); console.warn(x); }) : drop(e.target))), { rootMargin: '900px 0px' });
  const go = p => { p = Math.max(1, Math.min(doc.numPages, p || 1)); const y = pgs[p - 1].getBoundingClientRect().top + scrollY - 58 - $('.rd').offsetHeight - 6; scrollTo(0, y); mark(p); };
  let t; const mark = p => { if (p !== cur || pn.value != p) { cur = p; if (document.activeElement !== pn) pn.value = p; clearTimeout(t); t = setTimeout(() => { S.last = { ...S.last, ['b' + n]: p }; save(); if (!dead) history.replaceState(null, '', `#/book/${n}/${p}`); }, 400); } };
  const onScroll = () => { const top = 58 + $('.rd').offsetHeight + 90; for (const d of pgs) { const r = d.getBoundingClientRect(); if (r.bottom > top) { mark(+d.dataset.p); break; } } };
  size(); go(page); pgs.forEach(d => io.observe(d)); addEventListener('scroll', onScroll, { passive: true });
  $('.pv').onclick = () => go(cur - 1); $('.nx').onclick = () => go(cur + 1); pn.onchange = () => { pn.blur(); go(parseInt(pn.value, 10)); }; $('.ch').onchange = e => { if (e.target.value) go(+e.target.value); e.target.value = ''; };
  const z = f => { zoom = Math.max(0.6, Math.min(3, +(zoom * f).toFixed(2))); S.zoom = zoom; save(); const p = cur; size(); go(p); pgs.forEach(d => live.has(+d.dataset.p) && paint(d)); }; $('.zi').onclick = () => z(1.25); $('.zo').onclick = () => z(0.8);
  let w0 = box.clientWidth; const ro = new ResizeObserver(() => { if (Math.abs(box.clientWidth - w0) > 3) { w0 = box.clientWidth; const p = cur; size(); go(p); pgs.forEach(d => live.has(+d.dataset.p) && paint(d)); } }); ro.observe(box);
  return { go, book: n, destroy() { dead = true; clearTimeout(t); io.disconnect(); ro.disconnect(); removeEventListener('scroll', onScroll); task.destroy(); } };
}
