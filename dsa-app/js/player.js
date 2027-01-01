// The animation player: play, step, back, speed, your own numbers, and the code beside it.
import { draw, morph, hl, py, esc } from './draw.js';
import { parse, show, randomSet } from './input.js';

const LEG = { cur: 'now', cmp: 'compare or waiting', hit: 'found or new', move: 'just moved', bad: 'does not fit', done: 'finished', out: 'not needed any more' };
const IC = { back: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', next: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', re: '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M4 5v5h5M4.6 10A8 8 0 1 1 4 13.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' };

export function frames(v, args) {
  const F = [];
  v.run(structuredClone(args), (line, note, w, vars) => F.push({ line, note, w, vars: Object.fromEntries(Object.entries(vars || {}).map(([k, x]) => [k, py(x)])) }));
  return F;
}

export function thumb(v) {
  const F = frames(v, v.input.map(d => d.def)), f = F[Math.min(F.length - 1, Math.round(F.length * 0.45))];
  return `<div class="stage" aria-hidden="true">${draw(f.w, 360)}</div>`;
}

// Make the small picture just as small as its box needs.
export function fitThumbs(root) { root.querySelectorAll('.th').forEach(b => { const s = b.firstElementChild; s.style.setProperty('--z', Math.min(0.8, (b.clientHeight - 14) / Math.max(1, s.offsetHeight), (b.clientWidth - 16) / Math.max(1, s.scrollWidth)).toFixed(3)); }); }

export function mount(el, v, o = {}) {
  let args = o.args || v.input.map(d => structuredClone(d.def)), F = frames(v, args), i = 0, timer = null, speed = o.speed || 1800;
  const id = 'p' + Math.random().toString(36).slice(2, 7);
  el.innerHTML = `<div class="pl two" tabindex="-1" role="group" aria-label="Animation: ${esc(v.name)}"><div>
    <p class="idea">${esc(v.idea)}</p>
    <div class="stage" role="img" aria-label="Picture of this step. The text below explains it."></div>
    <div class="sw"><label class="vh" for="${id}r">Go to a step</label><input id="${id}r" class="scrub" type="range" min="0" value="0"></div>
    <div class="say"><div class="hd"><span class="n"></span><select aria-label="Speed"><option value="3200">Slow</option><option value="1800">Normal speed</option><option value="800">Fast</option></select></div><p aria-live="polite"></p></div>
    <div class="ctl"><button class="btn alt sq re" title="Start again" aria-label="Start again">${IC.re}</button><button class="btn alt bk1" aria-label="One step back">${IC.back}Back</button><button class="btn alt nx" aria-label="One step on">Step${IC.next}</button><button class="btn play">Play</button></div>
    <div class="vars" aria-label="Values now"></div><div class="lg"></div></div>
    <div class="codew"><div class="cl" tabindex="0" aria-label="Python code">${v.code.map(([c], k) => `<div data-l="${k + 1}"><s>${k + 1}</s>${hl(c) || ' '}</div>`).join('')}</div><p class="pw"></p></div>
    <details class="own"><summary>Try your own numbers</summary><form novalidate>${v.input.map((d, k) => `<label>${esc(d.label)}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-k="${k}"></label>`).join('')}<p class="err" role="alert" hidden></p><div class="row"><button class="btn sm">Show me</button><button type="button" class="btn alt sm rnd">Surprise me</button></div></form></details></div>`;
  const $ = s => el.querySelector(s), stage = $('.stage'), P = $('.pl'), rng = $('.scrub'), playB = $('.play'), W = () => Math.max(260, stage.clientWidth - 20);
  $('select').value = String(speed);
  const fill = () => el.querySelectorAll('.own input').forEach((x, k) => (x.value = show(v.input[k], args[k])));
  const html = f => draw(f.w, W());
  function size() {
    // Keep the stage as high as its highest picture, so the buttons do not jump.
    const t = document.createElement('div'); t.className = 'stage'; t.style.cssText = `position:absolute;visibility:hidden;width:${stage.clientWidth}px;min-height:0`; el.appendChild(t);
    let h = 0; const n = Math.min(F.length, 24); for (let k = 0; k < n; k++) { t.innerHTML = html(F[Math.floor((k * (F.length - 1)) / Math.max(1, n - 1))]); h = Math.max(h, t.offsetHeight); }
    t.remove(); stage.style.minHeight = Math.max(innerWidth < 600 ? 140 : 170, h) + 'px';
    // The same for the sentence: keep room for the longest one.
    const p = $('.say p'), old = p.textContent; p.style.minHeight = ''; let m = 0; for (const f of [...F].sort((a, b) => b.note.length - a.note.length).slice(0, 5)) { p.textContent = f.note; m = Math.max(m, p.offsetHeight); } p.textContent = old; p.style.minHeight = m + 'px';
  }
  function go(k, now) {
    i = Math.max(0, Math.min(F.length - 1, k)); const f = F[i], tmp = document.createElement('div'); tmp.className = 'stage'; tmp.innerHTML = html(f);
    if (now || !stage.firstChild) stage.innerHTML = tmp.innerHTML; else { tmp.setAttribute('style', stage.getAttribute('style') || ''); for (const a of ['role', 'aria-label']) tmp.setAttribute(a, stage.getAttribute(a)); morph(stage, tmp); }
    $('.say .n').textContent = `Step ${i + 1} of ${F.length}`; $('.say p').textContent = f.note; rng.value = i; rng.setAttribute('aria-valuetext', `Step ${i + 1} of ${F.length}`);
    const pv = i ? F[i - 1].vars : {}; $('.vars').innerHTML = Object.entries(f.vars).map(([n, x]) => `<span class="${pv[n] !== x ? 'new' : ''}">${esc(n)} = ${esc(x.length > 60 ? x.slice(0, 57) + '…' : x)}</span>`).join('');
    const box = $('.cl'); let on = null; box.querySelectorAll('div').forEach(d => { const y = +d.dataset.l === f.line; d.classList.toggle('on', y); if (y) on = d; });
    if (on) { const a = on.offsetTop - box.offsetTop; if (box.scrollHeight > box.clientHeight + 4 && (a < box.scrollTop || a > box.scrollTop + box.clientHeight - 40)) box.scrollTop = a - 60; }
    $('.pw').innerHTML = f.line ? `<b>Line ${f.line} in easy words:</b> ${esc(v.code[f.line - 1][1])}` : '<span class="g">The marked line shows what Python does now.</span>';
    $('.bk1').disabled = i === 0; $('.nx').disabled = i === F.length - 1; if (i === F.length - 1) { stop(); if (o.onEnd) o.onEnd(v); }
  }
  function stop() { clearInterval(timer); timer = null; playB.textContent = i === F.length - 1 ? 'Again' : 'Play'; }
  function play() { if (timer) return stop(); if (i === F.length - 1) go(0); playB.textContent = 'Pause'; timer = setInterval(() => { if (!el.isConnected) return stop(); go(i + 1); }, speed); setTimeout(() => timer && i === 0 && go(1), 500); }
  function load(a) { args = a; F = frames(v, a); rng.max = F.length - 1; fill(); const u = new Set(); F.forEach(f => f.w.forEach(w => Object.values(w.st || {}).concat(Object.values(w.est || {})).forEach(x => u.add(x)))); $('.lg').innerHTML = Object.entries(LEG).filter(([k]) => u.has(k)).map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join(''); size(); go(0, 1); stop(); }
  // On a phone: bring the picture, the sentence and the buttons onto one screen.
  const see = () => { const b = $('.ctl').getBoundingClientRect(); if (b.bottom > innerHeight - 70 || P.getBoundingClientRect().top < 40) scrollTo({ top: P.getBoundingClientRect().top + scrollY - 64, behavior: 'smooth' }); };
  $('.nx').onclick = () => { stop(); go(i + 1); see(); }; $('.bk1').onclick = () => { stop(); go(i - 1); }; $('.re').onclick = () => { go(0); stop(); }; playB.onclick = () => { play(); if (timer) see(); };
  rng.oninput = () => { stop(); go(+rng.value); }; $('select').onchange = e => { speed = +e.target.value; if (o.onSpeed) o.onSpeed(speed); if (timer) { stop(); play(); } };
  P.onkeydown = e => { if (/INPUT|SELECT|TEXTAREA|SUMMARY/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') { stop(); go(i + 1); } else if (e.key === 'ArrowLeft') { stop(); go(i - 1); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') play(); else return; e.preventDefault(); };
  const err = m => { const p = $('.own .err'); p.hidden = !m; p.textContent = m || ''; };
  $('.own form').onsubmit = e => { e.preventDefault(); try { const a = [...el.querySelectorAll('.own input')].map((x, k) => parse(v.input[k], x.value)); const m = v.check && v.check(a); if (m) throw new Error(m); err(''); load(a); P.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (x) { err(x.message); } };
  $('.rnd').onclick = () => { err(''); load(randomSet(v)); P.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  let w0 = 0; const ro = new ResizeObserver(() => { const w = stage.clientWidth; if (Math.abs(w - w0) > 4) { w0 = w; if (w) { size(); go(i, 1); } } }); load(args); w0 = stage.clientWidth; ro.observe(stage);
  return { destroy() { stop(); ro.disconnect(); }, go, get length() { return F.length; } };
}
