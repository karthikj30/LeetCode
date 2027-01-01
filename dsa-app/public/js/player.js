// The animation player: play, step, back, speed, full screen, read aloud, your own numbers, and the code beside it.
// It plays two kinds of animations: a topic animation (viz/*.js) and the recorded run of a LeetCode question (question.js).
import { draw, morph, hl, py, esc, track } from './draw.js';
import { parse, show, randomSet } from './input.js';

const LEG = { cur: 'now', cmp: 'compare or waiting', hit: 'found or new', move: 'just moved', bad: 'does not fit', done: 'finished', out: 'not needed any more' };
const ic = d => `<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC = { back: ic('M15 5l-7 7 7 7'), next: ic('M9 5l7 7-7 7'), re: ic('M4 5v5h5M4.6 10A8 8 0 1 1 4 13.5'), full: ic('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), small: ic('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'), voice: ic('M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11') };

export function frames(v, args) {
  const F = [];
  v.run(structuredClone(args), (line, note, w, vars) => F.push({ line, note, w, vars: Object.fromEntries(Object.entries(vars || {}).map(([k, x]) => [k, py(x)])) }));
  return F;
}
const fromViz = v => ({
  name: v.name, idea: v.idea, code: v.code, fields: v.input.map(d => d.label), other: 'Surprise me', def: () => v.input.map(d => structuredClone(d.def)), texts: a => a.map((x, k) => show(v.input[k], x)),
  parse: T => { const a = T.map((x, k) => parse(v.input[k], x)), m = v.check && v.check(a); if (m) throw new Error(m); return a; }, make: a => track(frames(v, a)), next: () => randomSet(v),
});

export function thumb(v) {
  const F = frames(v, v.input.map(d => d.def)), f = F[Math.min(F.length - 1, Math.round(F.length * 0.45))];
  return `<div class="stage" aria-hidden="true">${draw(f.w, 360)}</div>`;
}

// Make the small picture just as small as its box needs.
export function fitThumbs(root) { root.querySelectorAll('.th').forEach(b => { const s = b.firstElementChild; s.style.setProperty('--z', Math.min(0.8, (b.clientHeight - 14) / Math.max(1, s.offsetHeight), (b.clientWidth - 16) / Math.max(1, s.scrollWidth)).toFixed(3)); }); }

// Read a sentence aloud. Signs become words.
const canSpeak = 'speechSynthesis' in window;
const spoken = s => s.replace(/≤/g, ' at most ').replace(/≥/g, ' at least ').replace(/×/g, ' times ').replace(/−∞/g, 'minus infinity').replace(/∞/g, 'infinity').replace(/→/g, ', then ').replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/ = /g, ' is ').replace(/_/g, ' ').replace(/[[\]{}"“”]/g, ' ');
function speak(text, rate, end) {
  const s = speechSynthesis, u = new SpeechSynthesisUtterance(spoken(text)); s.cancel(); u.lang = 'en-US'; u.rate = rate; let over = false; const fin = () => { if (!over) { over = true; clearTimeout(t); end && end(); } };
  const t = setTimeout(fin, 2500 + text.length * 110); u.onend = fin; u.onerror = fin; s.speak(u);
}
function sparks(stage) {
  const C = ['#ffd84d', '#3ff0a0', '#5cb8ff', '#ff9f45', '#ff9be6'];
  for (let i = 0; i < 22; i++) { const s = document.createElement('i'), a = Math.random() * 6.28, d = 70 + Math.random() * 130; s.className = 'spark'; s.style.cssText = `background:${C[i % 5]};--x:${(Math.cos(a) * d).toFixed()}px;--y:${(Math.sin(a) * d).toFixed()}px;--r:${(Math.random() * 540).toFixed()}deg;animation-delay:${(Math.random() * 0.15).toFixed(2)}s`; s.onanimationend = () => s.remove(); stage.append(s); }
}

export function mount(el, v, o = {}) {
  const A = v.run ? fromViz(v) : v, id = 'p' + Math.random().toString(36).slice(2, 7);
  let args = A.def(), F = A.make(args), i = 0, timer = null, on = false, speed = o.speed || 1800, voice = false, dead = false, busy = false;
  el.innerHTML = `<div class="pl two" tabindex="-1" role="group" aria-label="Animation: ${esc(A.name)}"><div class="lft">
    ${A.idea ? `<p class="idea">${esc(A.idea)}</p>` : ''}
    <div class="stage" role="img" aria-label="Picture of this step. The text below explains it."></div>
    <div class="dock"><div class="sw"><label class="vh" for="${id}r">Go to a step</label><input id="${id}r" class="scrub" type="range" min="0" value="0"></div>
    <div class="say"><div class="hd"><span class="n"></span><span class="tools">${canSpeak ? `<button class="ib vo" aria-pressed="false" aria-label="Read the steps aloud" title="Read the steps aloud">${IC.voice}</button>` : ''}<button class="ib fu" aria-pressed="false" aria-label="Full screen" title="Full screen">${IC.full}</button><select aria-label="Speed"><option value="3200">Slow</option><option value="1800">Normal</option><option value="800">Fast</option></select></span></div><p aria-live="polite"></p></div>
    <div class="ctl"><button class="btn alt sq re" title="Start again" aria-label="Start again">${IC.re}</button><button class="btn alt bk1" aria-label="One step back">${IC.back}Back</button><button class="btn alt nx" aria-label="One step on">Step${IC.next}</button><button class="btn play">Play</button></div></div>
    <div class="vars" aria-label="Values now"></div><div class="lg"></div></div>
    <div class="codew"><div class="cl" tabindex="0" aria-label="Python code">${A.code.map(([c], k) => `<div data-l="${k + 1}"><s>${k + 1}</s>${hl(c) || ' '}</div>`).join('')}</div>${v.run ? '<p class="pw"></p>' : ''}</div>
    <details class="own"><summary>${A.fields.length ? 'Try your own numbers' : 'Try another example'}</summary><form novalidate>${A.fields.map((d, k) => `<label>${esc(d)}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-k="${k}"></label>`).join('')}<p class="err" role="alert" hidden></p><p class="hint" role="status" hidden></p><div class="row">${A.fields.length ? '<button class="btn sm shw">Show me</button>' : ''}<button type="button" class="btn alt sm rnd">${A.other}</button></div></form></details></div>`;
  const $ = s => el.querySelector(s), stage = $('.stage'), P = $('.pl'), rng = $('.scrub'), playB = $('.play'), W = () => Math.max(260, Math.min(stage.clientWidth - 20, 900));
  $('select').value = String(speed);
  const fill = () => { const T = A.texts(args); el.querySelectorAll('.own input').forEach((x, k) => (x.value = T[k])); };
  let zoom = 1; const html = f => draw(f.w, W() / zoom), look = () => `stage${on ? ' live' : ''}${speed < 1000 ? ' fast' : ''}`;
  function size() {
    // Keep room for the longest sentence, so the buttons do not jump.
    const p = $('.say p'), old = p.innerHTML; p.style.minHeight = ''; let m = 0; for (const f of [...F].sort((a, b) => b.note.length - a.note.length).slice(0, 5)) { p.textContent = f.note; m = Math.max(m, p.offsetHeight); } p.innerHTML = old; p.style.minHeight = m + 'px';
    // The same for the highest picture. If it does not fit between the top and the buttons, it is drawn a little smaller.
    const t = document.createElement('div'); t.className = 'stage'; $('.lft').appendChild(t); const n = Math.min(F.length, 70), room = innerHeight - $('.dock').offsetHeight - (P.classList.contains('full') ? 0 : matchMedia('(min-width:960px)').matches ? 70 : 132); let h = 0;
    for (const z of [1, 0.9, 0.8, 0.72]) {
      zoom = z; t.style.cssText = `position:absolute;visibility:hidden;width:${stage.clientWidth}px;min-height:0;--sz:${z}`; h = 0;
      for (let k = 0; k < n; k++) { t.innerHTML = html(F[Math.floor((k * (F.length - 1)) / Math.max(1, n - 1))]); h = Math.max(h, t.offsetHeight); } if (h <= room) break;
    }
    t.remove(); stage.style.setProperty('--sz', zoom); stage.style.minHeight = Math.max(innerWidth < 600 ? 140 : 170, h) + 'px';
  }
  function go(k, now) {
    const from = i; i = Math.max(0, Math.min(F.length - 1, k)); const f = F[i], tmp = document.createElement('div'); tmp.innerHTML = html(f);
    if (now || !stage.firstChild) stage.innerHTML = tmp.innerHTML; else { for (const a of stage.attributes) tmp.setAttribute(a.name, a.value); morph(stage, tmp); }
    stage.className = look();
    $('.say .n').textContent = `Step ${i + 1} of ${F.length}`; $('.say p').innerHTML = f.y ? esc(f.note).replace(/(Yes|No)\.$/, `<b class="yn${f.y}">$1.</b>`) : esc(f.note); rng.value = i; rng.setAttribute('aria-valuetext', `Step ${i + 1} of ${F.length}`); rng.style.setProperty('--p', (F.length > 1 ? (i / (F.length - 1)) * 100 : 100) + '%');
    const pv = i ? F[i - 1].vars : {}; $('.vars').innerHTML = Object.entries(f.vars).map(([n, x]) => `<span class="${pv[n] !== x ? 'new' : ''}">${esc(n)} = ${esc(x.length > 60 ? x.slice(0, 57) + '…' : x)}</span>`).join('');
    const box = $('.cl'); let at = null; box.querySelectorAll('div').forEach(d => { const y = +d.dataset.l === f.line; d.classList.toggle('on', y); if (y) at = d; });
    if (at) { const a = at.offsetTop - box.offsetTop; if (box.scrollHeight > box.clientHeight + 4 && (a < box.scrollTop || a > box.scrollTop + box.clientHeight - 40)) box.scrollTop = a - 60; }
    if ($('.pw')) $('.pw').innerHTML = f.line ? `<b>Line ${f.line} in easy words:</b> ${esc(A.code[f.line - 1][1])}` : '<span class="g">The marked line shows what Python does now.</span>';
    $('.bk1').disabled = $('.re').disabled = i === 0; $('.nx').disabled = i === F.length - 1;
    if (i === F.length - 1) { stop(1); if (from < i && !now) sparks(stage); if (o.onEnd) o.onEnd(v); }
  }
  const quiet = () => canSpeak && speechSynthesis.cancel(), rate = () => (speed > 3000 ? 0.85 : speed < 1000 ? 1.25 : 1);
  function stop(end) { clearTimeout(timer); on = false; playB.textContent = i === F.length - 1 ? 'Again' : 'Play'; stage.classList.remove('live'); if (voice) { if (end && i) speak(F[i].note, rate()); else quiet(); } }
  const later = ms => { clearTimeout(timer); timer = setTimeout(() => { if (!el.isConnected) return stop(); go(i + 1); if (on) wait(); }, ms); };
  const wait = () => { if (voice) speak(F[i].note, rate(), () => on && later(260)); else later(speed); };
  function play() { if (on) return stop(); if (i === F.length - 1) go(0); on = true; stage.className = look(); playB.textContent = 'Pause'; if (i || voice) wait(); else later(500); }
  function step(k) { stop(); go(k); if (voice && i < F.length - 1) speak(F[i].note, rate()); }
  function set(a, frames) { args = a; F = frames; rng.max = F.length - 1; fill(); const u = new Set(); F.forEach(f => f.w.forEach(w => Object.values(w.st || {}).concat(Object.values(w.est || {})).forEach(x => u.add(x)))); $('.lg').innerHTML = Object.entries(LEG).filter(([k]) => u.has(k)).map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join(''); stop(); i = 0; size(); go(0, 1); }
  // On a phone: bring the picture, the sentence and the buttons onto one screen.
  // Is a part of the picture behind the buttons? Then scroll until as much as possible can be seen.
  const see = () => {
    if (P.classList.contains('full')) return; const top = 64, t = P.getBoundingClientRect().top, a = stage.getBoundingClientRect(), d = $('.dock').getBoundingClientRect(), room = innerHeight - (matchMedia('(min-width:960px)').matches ? 0 : 66) - d.height, to = a.top - t + a.height + top > room ? a.top : t;
    if ((a.bottom > d.top + 6 || d.bottom > innerHeight + 4) && to > top + 6 || t < 40 && a.top < 40 && a.height < room - top) scrollTo({ top: to + scrollY - top, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  $('.nx').onclick = () => { step(i + 1); see(); }; $('.bk1').onclick = () => step(i - 1); $('.re').onclick = () => { step(0); }; playB.onclick = () => { play(); if (on) see(); };
  rng.oninput = () => { stop(); go(+rng.value); }; $('select').onchange = e => { speed = +e.target.value; if (o.onSpeed) o.onSpeed(speed); stage.className = look(); if (on) { stop(); play(); } };
  if (canSpeak) $('.vo').onclick = e => { voice = !voice; e.currentTarget.setAttribute('aria-pressed', voice); if (!voice) { quiet(); if (on) later(speed); } else if (on) wait(); else speak(F[i].note, rate()); };
  const fu = $('.fu'), full = b => { P.classList.toggle('full', b); document.documentElement.classList.toggle('nofocus', b); fu.setAttribute('aria-pressed', b); fu.innerHTML = b ? IC.small : IC.full; fu.setAttribute('aria-label', b ? 'Close full screen' : 'Full screen'); fu.title = b ? 'Close full screen' : 'Full screen'; if (b) P.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); };
  const offFull = () => { if (!document.fullscreenElement && P.classList.contains('full')) full(false); }; fu.onclick = () => full(!P.classList.contains('full')); document.addEventListener('fullscreenchange', offFull);
  P.onkeydown = e => { if (e.key === 'Escape' && P.classList.contains('full')) { full(false); return; } if (/INPUT|SELECT|TEXTAREA|SUMMARY/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') step(i + 1); else if (e.key === 'ArrowLeft') step(i - 1); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') play(); else return; e.preventDefault(); };
  const err = (m, soft) => { const p = $('.own .err'), h = $('.own .hint'); p.hidden = !m; p.textContent = m || ''; h.hidden = !soft; h.textContent = soft || ''; };
  async function use(pick) {
    if (busy) return; busy = true; const B = $('.own .row'); let slow;
    try {
      const a = pick(), r = A.make(a); let fr = r;
      if (r instanceof Promise) { slow = setTimeout(() => err('', 'Starting Python. The first time takes a few seconds…'), 300); B.querySelectorAll('button').forEach(b => (b.disabled = true)); fr = await r; }
      clearTimeout(slow); if (dead) return; err('', A.warn ? A.warn(a, fr) : ''); set(a, fr); P.classList.contains('full') ? P.scrollTo(0, 0) : P.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } catch (x) { clearTimeout(slow); if (!dead) err(x.message); } finally { busy = false; if (!dead) B.querySelectorAll('button').forEach(b => (b.disabled = false)); }
  }
  $('.own form').onsubmit = e => { e.preventDefault(); if (A.fields.length) use(() => A.parse([...el.querySelectorAll('.own input')].map(x => x.value))); };
  $('.own .rnd').onclick = () => use(() => A.next());
  let w0 = 0; const ro = new ResizeObserver(() => { const w = stage.clientWidth; if (Math.abs(w - w0) > 4) { w0 = w; if (w) { size(); go(i, 1); } } }); set(args, F); w0 = stage.clientWidth; ro.observe(stage);
  return { destroy() { dead = true; clearTimeout(timer); on = false; quiet(); document.documentElement.classList.remove('nofocus'); document.removeEventListener('fullscreenchange', offFull); ro.disconnect(); }, go, get length() { return F.length; } };
}
