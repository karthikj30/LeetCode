// The app itself: which screen to show, the plan, the lessons, settings.
import { esc, get, data, newScreen, ext, back, lv, count, toast, videoRow } from './ui.js';
import { S, save, touch, toggle, streak, dueQuestions, dueCards, restore, reset, day } from './store.js';
import { VIZ } from './viz/all.js';
import { mount, thumb, fitThumbs } from './player.js';
import { defs } from './draw.js';
import { runnable } from './editor.js';
import * as P from './practice.js';
import { extras } from './extras.js';
import { together, homeLine } from './pair.js';
import * as T from './together.js';
import { books, reader, url as bookUrl } from './reader.js';

const main = document.querySelector('main'), html = document.documentElement;
let live = null; const clean = () => { live?.destroy?.(); live = null; };
const vizOf = id => VIZ.filter(v => v.topic === id);
const vcard = v => `<a class="vc" href="#/watch/${v.id}"><div class="th">${thumb(v)}</div><b>${esc(v.name)}</b><span class="i">${esc(v.idea)}</span></a>`;
const player = (box, v) => { live?.destroy?.(); live = mount(box, v, { speed: S.speed, onSpeed: s => { S.speed = s; save(); }, onEnd: x => { if (!S.seen[x.id]) { S.seen[x.id] = day(); touch(); save(); } } }); };
const seg = (L, cur) => `<nav class="seg" aria-label="Parts of this page">${L.map(([u, t]) => `<a href="${u}" ${u === cur ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

/* ---- plan ---- */
const firstOpen = plan => plan.days.find(d => !S.days[d.d]);
const month = (plan, now) => `<div class="month">${plan.weeks.map(w => `<div class="wk"><b>Week ${w.n}</b>${plan.days.filter(d => d.wk === w.n).map(d => box(d, now)).join('')}</div>`).join('')}<div class="wk"><b>End</b>${plan.days.filter(d => d.wk > 4).map(d => box(d, now)).join('')}</div></div>`;
const box = (d, now) => `<a class="dbox ${S.days[d.d] ? 'ok' : d.d === now ? 'now' : ''}" href="#/day/${d.d}" aria-label="Day ${d.d}: ${esc(d.t.map(t => t[0]).join(', '))}${S.days[d.d] ? ', done' : d.d === now ? ', next' : ''}">${S.days[d.d] ? '✓' : d.d}</a>`;
const names = d => d.t.map(t => t[0]).join(', ');

async function home() {
  const plan = await data('plan'), d = firstOpen(plan), done = plan.days.filter(x => S.days[x.d]).length, dq = dueQuestions().length, dc = dueCards().length, st = streak(), fresh = !S.use.length;
  main.innerHTML = `${fresh ? `<h1>Learn DSA from zero, in <span class="hl">easy English</span></h1><p class="lead">DSA means data structures and algorithms: how to store things, and how to find them fast. 30 days, 2 hours a day. You need no coding before you start.</p>` : `<h1>${d ? `Day ${d.d}: ${esc(names(d))}` : 'You finished the month!'}</h1>`}
  ${d ? `<div class="easy">${fresh ? `<h2>Day 1: ${esc(names(d))}</h2>` : ''}${d.t.filter(t => t[2]).map(t => `<p class="big" style="margin:8px 0"><b>${esc(t[0])}.</b> ${esc(t[2])}</p>`).join('') || `<p class="big">${d.test ? 'A lighter day. Finish what is open, then do the self-test.' : d.d === 29 ? 'Three questions without help, like in a real interview.' : 'Look back at the month and solve the hardest questions again.'}</p>`}<div class="row" style="margin-top:14px"><a class="btn" href="#/day/${d.d}">${Object.keys(S.steps).some(k => k.startsWith(d.d + '.')) ? 'Go on with' : 'Start'} Day ${d.d}</a><span class="g">about ${d.sum} minutes</span></div></div>` : `<div class="easy"><p class="big">Now finish the rest of Blind 75, week by week.</p><a class="btn" href="#/plan">See weeks 5 to 8</a></div>`}
  <div class="pln"></div>
  ${dq || dc ? `<section class="sec"><h2>Do again today</h2><p>You forget less if you do it once more after some days.</p><div class="row">${dq ? `<a class="btn alt" href="#/practice">${count(dq, 'question')}</a>` : ''}${dc ? `<a class="btn alt" href="#/cards/due">${count(dc, 'card')}</a>` : ''}</div></section>` : ''}
  <section class="sec"><h2>Your 30 days</h2><p class="g">${done} of 30 days done${st > 1 ? ` · you learned ${st} days in a row` : ''}</p>${month(plan, d?.d)}<a href="#/plan">See the whole plan</a></section>
  <section class="sec"><h2>${fresh ? 'Look around first' : 'More'}</h2><ul class="list">
   <li><a class="it" href="#/five"><span class="tx"><b>DSA in five pictures</b><small>The big idea in two minutes</small></span></a></li>
   <li><a class="it" href="#/watch/binary-search"><span class="tx"><b>Watch an animation</b><small>Find a number in a sorted list, step by step</small></span></a></li>
   <li><a class="it" href="#/words"><span class="tx"><b>Word list</b><small>Every technical word in one easy sentence</small></span></a></li>
   <li><a class="it" href="#/together"><span class="tx"><b>Learn with a partner</b><small>See each other's progress, help each other, watch videos together</small></span></a></li></ul></section>`; homeLine(main.querySelector('.pln'));
}

async function planPage() {
  const plan = await data('plan'), d = firstOpen(plan), Q = new Map((await data('questions')).map(q => [q.k, q])), can = await P.canSolve();
  main.innerHTML = `<h1>The 30-day plan</h1><p class="lead">2 hours a day, about half of it for solving. Missed a day? Just go on with the next open day. Do not do two days at once.</p>${plan.weeks.map(w => `<section class="sec"><h2>Week ${w.n}: ${esc(w.name)}</h2><p>${esc(w.goal)}</p><ul class="list">${plan.days.filter(x => x.wk === w.n).map(x => drow(x, d)).join('')}</ul></section>`).join('')}<section class="sec"><h2>Days 29 and 30</h2><ul class="list">${plan.days.filter(x => x.wk > 4).map(x => drow(x, d)).join('')}</ul></section>
  <section class="sec"><h2>After month 1</h2><p>First finish the rest of Blind 75, four weeks more. After that: NeetCode 150, then one big sheet. Book 2 says why on <a href="#/book/2/${plan.pages.after}">page ${plan.pages.after}</a>.</p>${plan.after.map(([n, days, t, qs]) => `<h3 style="margin-top:20px">Week ${n} <span class="g">(days ${days})</span></h3><p>${t.map(x => `<a href="#/topic/${topicId(x)}">${esc(x)}</a>`).join(', ')}</p><details class="ansd"><summary>${count(qs.length, 'question')}</summary><ul class="list">${qs.map(k => Q.get(k)).filter(Boolean).map(q => P.qrow(q, can)).join('')}</ul></details>`).join('')}</section>`;
  P.ticks(main);
}
const drow = (x, d) => `<li><a class="it" href="#/day/${x.d}"><span class="chk ${S.days[x.d] ? 'ok' : ''}" aria-hidden="true">✓</span><span class="tx"><b>Day ${x.d}: ${esc(names(x))}</b><small>${x.sum} minutes${x.s.length ? ` · ${count(x.s.length, 'question')}` : ''}${S.days[x.d] ? ' · done' : ''}</small></span>${d?.d === x.d ? '<span class="tag">Next</span>' : ''}</a></li>`;
const topicId = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');

async function dayPage(n) {
  const plan = await data('plan'), d = plan.days.find(x => x.d === +n); if (!d) { location.replace('#/plan'); return; }
  const can = await P.canSolve(), Q = new Map((await data('questions')).map(q => [q.k, q])), py = await data('python'), sm = d.s.reduce((a, [, m]) => a + m, 0);
  const chap = s => (/^Book 1, Chapter/.test(s) ? s.match(/\d+/g).slice(1).map(k => py[k - 1]).map(c => `<a href="#/python/${c.n}">${c.n}. ${esc(c.name)}</a>`).join('<br>') : null);
  const viz = [...new Set(d.t.flatMap(t => (t[1]?.startsWith('#/topic/') ? vizOf(t[1].slice(8)) : t[0] === 'Loops' ? vizOf('python-basics') : [])))], steps = [];
  if (d.t.some(t => t[1])) steps.push(['idea', 'Read the idea', 0, `<ul>${d.t.filter(t => t[1]).map(t => `<li><a href="${t[1]}"><b>${esc(t[0])}</b></a>: ${esc(t[2])}</li>`).join('')}</ul>`]);
  if (d.w.length) steps.push(['watch', d.w.length > 1 ? 'Watch the videos' : 'Watch the video', d.m.watch, `<ul>${d.w.map(v => `<li>${ext(v.u, esc(v.t))}<br><small class="g">${esc(v.ch)} · ${v.m} minutes${v.p && v.p !== 'all' ? ` · only ${esc(v.p)}` : ''}</small></li>`).join('')}</ul><p class="g">You want Hindi? Open the topic: there is a Hindi video for almost every one.</p>`]);
  if (viz.length || d.v) steps.push(['move', 'See it move', 0, `<ul>${viz.map(v => `<li><a href="#/watch/${v.id}">${esc(v.name)}</a></li>`).join('')}${d.v ? `<li>${ext(d.v, 'Another animation, on a website')}</li>` : ''}</ul>`]);
  if (d.r.length) steps.push(['read', 'Read', d.m.read, `<ul>${d.r.map(([t, u, m]) => `<li>${chap(t) || (u ? ext(u, esc(t)) : esc(t))}${d.r.length > 1 ? ` <small class="g">${m} minutes</small>` : ''}</li>`).join('')}</ul>`]);
  if (d.c) steps.push(['write', 'Close it all and write', d.c[1], `<p>${esc(d.c[0])}. Use an <a href="#/code">empty Python page</a>.</p>`]);
  if (d.x) steps.push(['ex', 'Exercises', d.m.solve - sm, `<p>${esc(d.x)}. They are at the end of each chapter: ${[...new Set(d.t.filter(t => t[1]?.startsWith('#/python')).map(t => `<a href="${t[1]}">${esc(t[0])}</a>`))].join(', ')}.</p>`]);
  if (d.s.length) steps.push(['solve', d.d === 29 ? 'Solve without help' : 'Solve', sm, `<ul class="list">${d.s.map(([k, m]) => P.qrow(Q.get(k), can, { min: m })).join('')}</ul>${d.d === 29 ? '<p>No hints and no notes. Say out loud what you think, like in an interview.</p>' : ''}`]);
  if (d.rv) steps.push(['again', 'Do again from memory', d.m.revise, Array.isArray(d.rv) ? `<ul>${d.rv.map(k => Q.get(k)).map(q => `<li><a href="#/solve/${q.k}">${q.k}. ${esc(q.t)}</a></li>`).join('')}</ul>${d.rv.length > 2 ? '<p class="g">Not enough time for all? Say the idea out loud and only write the hard ones.</p>' : ''}` : `<p>${esc(d.rv)}.</p>`]);
  if (d.test) steps.push(['test', `Self-test ${d.test}`, d.m.test, `<p><a href="#/tests/${d.test}">Open the self-test</a>. Paper, an empty page, no help.</p>`]);
  const ok = k => !!S.steps[`${d.d}.${k}`];
  const wd = plan.weeks.find(w => w.n === d.wk);
  main.innerHTML = `${back('#/plan', 'The plan')}<h1>Day ${d.d}: ${esc(names(d))}</h1><p class="lead">${wd ? `Week ${wd.n} · ` : ''}about ${d.sum} minutes. Go from top to bottom.</p>${steps.map(([k, t, m, b]) => `<div class="step"><button class="chk" role="checkbox" aria-checked="${ok(k)}" data-s="${k}" aria-label="${esc(t)}: done">✓</button><div><h3>${t}<small>${m ? m + ' minutes' : 'a few minutes'}</small></h3>${b}</div></div>`).join('')}
  <div class="row" style="margin-top:24px"><button class="btn fin"></button>${d.d > 1 ? `<a class="btn alt" href="#/day/${d.d - 1}">Day ${d.d - 1}</a>` : ''}${d.d < 30 ? `<a class="btn alt" href="#/day/${d.d + 1}">Day ${d.d + 1}</a>` : ''}</div>`;
  const fin = main.querySelector('.fin'), lab = () => (fin.textContent = S.days[d.d] ? 'Day done ✓ (undo)' : `Day ${d.d} is done`); lab();
  fin.onclick = () => { if (toggle('days', d.d)) { toast(d.d === 30 ? 'You did it. The whole month!' : `Day ${d.d} done. Well done!`); } lab(); };
  main.querySelectorAll('[data-s]').forEach(b => (b.onclick = () => { b.setAttribute('aria-checked', toggle('steps', `${d.d}.${b.dataset.s}`)); if (steps.every(([k]) => ok(k)) && !S.days[d.d]) { toggle('days', d.d); toast(`Day ${d.d} done. Well done!`); lab(); } }));
  P.ticks(main);
}

/* ---- learn ---- */
async function learn(tab) {
  const D = await data('topics'), py = await data('python');
  const L = tab === 'python' ? `<p class="lead">Python is the language that you use for everything here. Start at 1.</p><ul class="list">${py.map(c => `<li><a class="it" href="#/python/${c.n}"><span class="chk ${S.topics['py' + c.n] ? 'ok' : ''}" aria-hidden="true">✓</span><span class="tx"><b>${c.n}. ${esc(c.name)}</b><small>${c.day ? 'Day ' + c.day : 'Look things up here'}</small></span></a></li>`).join('')}<li><a class="it" href="#/python/cheat"><span class="tx"><b>Cheat sheet</b><small>All of Python for DSA on one page</small></span></a></li></ul>`
    : `<p class="lead">From easy to hard. New here? Look at <a href="#/five">DSA in five pictures</a> first.</p>${D.parts.map(([p, name, when]) => `<section class="sec"><h2>${esc(name)}</h2><p class="g">${esc(when)}</p><ul class="list">${D.topics.filter(t => t.part === p).map(t => `<li><a class="it" href="#/topic/${t.id}"><span class="chk ${S.topics[t.id] ? 'ok' : ''}" aria-hidden="true">✓</span><span class="tx"><b>${esc(t.name)}</b><small>${plain(t.what).split(/(?<=[.!?])\s/)[0]}</small></span></a></li>`).join('')}</ul></section>`).join('')}`;
  main.innerHTML = `<h1>Learn</h1>${seg([['#/learn', 'DSA topics'], ['#/learn/python', 'Python basics']], tab === 'python' ? '#/learn/python' : '#/learn')}${L}`;
}
const plain = s => { const d = document.createElement('div'); d.innerHTML = s; return esc(d.textContent); };

const PARTS = [['idea', 'Idea'], ['watch', 'See it move'], ['read', 'Lesson'], ['remember', 'Remember'], ['quiz', 'Quiz'], ['practice', 'Practice']];
async function topic(id, part = 'idea') {
  const D = await data('topics'), i = D.topics.findIndex(t => t.id === id), t = D.topics[i]; if (!t) { location.replace('#/learn'); return; }
  const V = vizOf(id), have = PARTS.filter(([k]) => (k !== 'watch' || V.length) && (k !== 'remember' || t.cards)), k = Math.max(0, have.findIndex(p => p[0] === part)); part = have[k][0];
  const u = p => `#/topic/${id}${p === 'idea' ? '' : '/' + p}`, nx = have[k + 1], nt = D.topics[i + 1];
  main.classList.toggle('wide', part === 'watch');
  main.innerHTML = `${back('#/learn', 'All topics')}<h1>${esc(t.name)}</h1><p class="g" style="margin:4px 0 0">${/^\d/.test(t.day) ? 'Day ' : ''}${esc(t.day || 'Extra topic')} · <a href="#/book/4/${t.p4}">Book 4, page ${t.p4}</a>${t.p3 ? ` · <a href="#/book/3/${t.p3}">Book 3, page ${t.p3}</a>` : ''}</p>${seg(have.map(([p, n]) => [u(p), n]), u(part))}<div class="z"></div><div class="xt"></div>
  <div class="row" style="margin-top:26px">${nx ? `<a class="btn" href="${u(nx[0])}">Next: ${nx[1]}</a>` : `<button class="btn know"></button>${nt ? `<a class="btn alt" href="#/topic/${nt.id}">Next topic: ${esc(nt.name)}</a>` : ''}`}</div>`;
  const z = main.querySelector('.z'), know = main.querySelector('.know'); if (part !== 'quiz') extras(main.querySelector('.xt'), 't-' + id, t.name, '#/topic/' + id);
  if (know) { const lab = () => (know.textContent = S.topics[id] ? 'I know this topic ✓ (undo)' : 'I know this topic now'); lab(); know.onclick = () => { toggle('topics', id); lab(); }; }
  if (part === 'idea') z.innerHTML = `<div class="easy"><p class="big">${t.what}</p></div><h2>Try it by hand</h2><p>${t.hand[0]}</p><ol class="hand">${t.hand[1].map(s => `<li>${s}</li>`).join('')}</ol><p><b>${t.hand[2]}</b></p>${t.trick ? `<div class="trick">${t.trick}</div>` : ''}`;
  if (part === 'watch') { z.innerHTML = `${V.length > 1 ? `<div class="seg" role="group" aria-label="Choose an animation">${V.map((v, j) => `<button aria-pressed="${!j}" data-j="${j}">${esc(v.name)}</button>`).join('')}</div>` : ''}<div class="px"></div>`; const px = z.querySelector('.px'); player(px, V[0]); z.querySelectorAll('[data-j]').forEach(b => (b.onclick = () => { z.querySelectorAll('[data-j]').forEach(x => x.setAttribute('aria-pressed', x === b)); player(px, V[b.dataset.j]); })); }
  if (part === 'read') { z.innerHTML = `<div class="les">${await get(`data/topics/${id}.html`, 1)}</div>`; runnable(z); }
  if (part === 'remember') {
    z.innerHTML = `<h2>One line to remember</h2><div class="trick">${t.trick}${t.tricksrc ? `<small>${esc(t.tricksrc)}</small>` : ''}</div><h2 style="margin-top:26px">A picture for your head</h2><p style="font-size:1.08rem">${t.story}</p><h2 style="margin-top:26px">If the question says …</h2><div class="les"><div class="tw"><table><thead><tr><th>If you read</th><th>think of</th></tr></thead><tbody>${t.iff.map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</tbody></table></div></div>${t.nots?.length ? `<h2 style="margin-top:26px">Be careful</h2><ul>${t.nots.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<h2 style="margin-top:26px">Flashcards</h2><div class="fcz"></div>`; P.cardsPlay(z.querySelector('.fcz'), P.cardsOf(t));
  }
  if (part === 'quiz') { const Q = await data('quiz'); P.quizPlay(z, Q[id], g => { S.quiz[id] = Math.max(S.quiz[id] || 0, g); touch(); save(); }); }
  if (part === 'practice') {
    const Q = await data('questions'), can = await P.canSolve(), mine = new Set(t.practice || []), L = Q.filter(q => q.c === id || mine.has(q.k)), more = Q.filter(q => q.g === id && !L.includes(q)), O = { Easy: 0, Medium: 1, Hard: 2 };
    L.sort((a, b) => (a.day || 99) - (b.day || 99) || (O[a.d] ?? 3) - (O[b.d] ?? 3)); const first = L.length ? L : more.splice(0, 6);
    z.innerHTML = `<h2>Questions</h2><ul class="list">${first.map(q => P.qrow(q, can)).join('')}</ul>${more.length ? `<details class="ansd"><summary>${count(more.length, 'more question')}</summary><ul class="list">${more.map(q => P.qrow(q, can)).join('')}</ul></details>` : ''}${t.videos?.length ? `<h2 style="margin-top:28px">Videos</h2><ul class="list">${t.videos.map(videoRow).join('')}</ul>` : ''}${t.article || t.visual ? `<h2 style="margin-top:28px">Websites</h2><ul class="list">${[[t.article, 'Article'], [t.visual, 'Animation']].filter(x => x[0]).map(([a, n]) => `<li><div class="it"><span class="tx">${ext(a[0], `<b>${esc(a[1])}</b>`)}<small>${esc(a[2])}${a[3] ? ` · ${a[3]} minutes` : ''}</small></span><span class="tag">${n}</span></div></li>`).join('')}</ul>` : ''}`; P.ticks(z);
  }
}

async function python(n) {
  const L = await data('python'), c = L[n - 1];
  if (n === 'cheat') { main.innerHTML = `${back('#/learn/python', 'Python basics')}<h1>Python cheat sheet</h1><div class="les">${await get('data/python/cheat.html', 1)}</div>`; runnable(main); return; }
  if (!c) { location.replace('#/learn/python'); return; }
  main.innerHTML = `${back('#/learn/python', 'Python basics')}<h1>${c.n}. ${esc(c.name)}</h1><p class="g" style="margin:4px 0 0">${c.day ? `<a href="#/day/${c.day}">Day ${c.day}</a> · ` : ''}<a href="#/book/1/${c.p1}">Book 1, page ${c.p1}</a></p><div class="les">${await get(`data/python/${c.n}.html`, 1)}</div>
  ${c.videos?.length ? `<section class="sec"><h2>Videos</h2><ul class="list">${c.videos.map(videoRow).join('')}</ul></section>` : ''}${c.doc ? `<p>Official page: ${ext(c.doc[1], esc(c.doc[0]))}</p>` : ''}
  <div class="xt"></div><div class="row" style="margin-top:26px"><button class="btn know"></button>${L[n] ? `<a class="btn alt" href="#/python/${+n + 1}">Next: ${esc(L[n].name)}</a>` : ''}</div>`;
  runnable(main); extras(main.querySelector('.xt'), 'py' + n, `${c.n}. ${c.name}`, '#/python/' + n); const b = main.querySelector('.know'), lab = () => (b.textContent = S.topics['py' + n] ? 'I know this chapter ✓ (undo)' : 'I know this chapter now'); lab(); b.onclick = () => { toggle('topics', 'py' + n); lab(); };
}

async function five() { main.innerHTML = `${back('#/learn', 'Learn')}<h1>DSA in five pictures</h1><div class="les">${await get('data/topics/_five.html', 1)}</div><p><a class="btn" href="#/topic/big-o">Next: Big-O</a></p>`; runnable(main); }

/* ---- watch ---- */
async function watch(id) {
  const T = (await data('topics')).topics;
  if (!id) {
    const can = await P.canSolve(); main.classList.add('wide');
    main.innerHTML = `<h1>See it move</h1><p class="lead">Each animation shows the picture, one easy sentence and the Python line for every step. You can type in your own numbers.</p><a class="card qlink" href="#/questions"><span><b>${can.size} LeetCode questions</b><small>Every one has its own animation and an easy explanation.</small></span><span aria-hidden="true">›</span></a><h2 style="margin-top:28px">${VIZ.length} animations about the ideas</h2><label class="row" style="margin:14px 0"><span>Go to</span><select class="jt">${T.filter(t => vizOf(t.id).length).map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><div class="wgrid">${T.filter(t => vizOf(t.id).length).map(t => `<section class="sec" id="w-${t.id}"><h2>${esc(t.name)}</h2><div class="cards" data-t="${t.id}" style="min-height:215px"></div></section>`).join('')}</div>`;
    const io = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.innerHTML = vizOf(e.target.dataset.t).map(vcard).join(''); e.target.style.minHeight = ''; fitThumbs(e.target); } }), { rootMargin: '700px' }); main.querySelectorAll('.cards').forEach(c => io.observe(c));
    main.querySelector('.jt').onchange = e => document.getElementById('w-' + e.target.value).scrollIntoView(); return { destroy: () => io.disconnect() };
  }
  const i = VIZ.findIndex(v => v.id === id), v = VIZ[i]; if (!v) { location.replace('#/watch'); return; } const t = T.find(x => x.id === v.topic);
  const O = T.flatMap(x => vizOf(x.id)), nx = O[O.indexOf(v) + 1];
  main.classList.add('wide'); main.innerHTML = `${back('#/watch', 'All animations')}<h1>${esc(v.name)}</h1><p class="g" style="margin:4px 0 14px">Topic: <a href="#/topic/${t.id}">${esc(t.name)}</a></p><div class="px"></div><div class="xt"></div><div class="row" style="margin-top:20px">${nx ? `<a class="btn alt" href="#/watch/${nx.id}">Next: ${esc(nx.name)}</a>` : ''}</div>`; player(main.querySelector('.px'), v); extras(main.querySelector('.xt'), 'v-' + v.id, v.name, '#/watch/' + v.id);
}

/* ---- words, search, settings ---- */
async function words() { const G = await data('glossary'), T = (await data('topics')).topics; main.innerHTML = `${back('#/', 'Today')}<h1>Word list</h1><p class="lead">${G.length} technical words, each in easy English.</p><dl class="wdl">${G.map(([w, m, t]) => { const x = T.find(y => y.id === t); return `<dt>${esc(w)}</dt><dd>${m}${x ? ` <a href="#/topic/${t}">${esc(x.name)}</a>` : ''}</dd>`; }).join('')}</dl>`; }

async function search(q0 = '') {
  const [T, Y, G, Q, can] = await Promise.all([data('topics'), data('python'), data('glossary'), data('questions'), P.canSolve()]);
  main.innerHTML = `<h1>Search</h1><label><span class="vh">Search for</span><input type="search" placeholder="For example: stack, sort, Two Sum" autofocus></label><div class="r" aria-live="polite"></div>`; const inp = main.querySelector('input'), r = main.querySelector('.r');
  const row = (u, t, s) => `<li><a class="it" href="${u}"><span class="tx"><b>${esc(t)}</b><small>${s}</small></span></a></li>`, sec = (n, L) => (L.length ? `<section class="sec"><h2>${n}</h2><ul class="list">${L.join('')}</ul></section>` : '');
  const go = () => { const s = inp.value.trim().toLowerCase(); history.replaceState(null, '', '#/search' + (s ? '/' + encodeURIComponent(s) : '')); if (s.length < 2) { r.innerHTML = '<p class="g">Type two letters or more.</p>'; return; } const h = (...x) => x.some(y => String(y || '').toLowerCase().includes(s));
    const out = sec('Topics', T.topics.filter(t => h(t.name, t.what, ...(t.iff || []).map(x => x[0]))).map(t => row(`#/topic/${t.id}`, t.name, plain(t.what)))) + sec('Python', Y.filter(c => h(c.name)).map(c => row(`#/python/${c.n}`, c.name, `Chapter ${c.n}`))) + sec('Animations', VIZ.filter(v => h(v.name, v.idea)).map(v => row(`#/watch/${v.id}`, v.name, esc(v.idea)))) + sec('Words', G.filter(g => h(g[0])).map(g => `<li><div class="it"><span class="tx"><b>${esc(g[0])}</b><small>${g[1]}</small></span></div></li>`)) + sec('Questions', Q.filter(q => h(q.t) || String(q.k) === s).slice(0, 25).map(q => P.qrow(q, can)));
    r.innerHTML = out || '<p>Nothing found. Try a shorter word, for example "tree".</p>'; };
  P.ticks(r); inp.value = q0; inp.oninput = go; go(); inp.focus();
}

const isDark = () => (S.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
document.querySelector('.thm').onclick = () => { S.theme = isDark() ? 'light' : 'dark'; save(); look(); const b = main.querySelector(`[data-theme="${S.theme}"]`); b?.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
const look = () => { html.dataset.size = S.size || 1; const t = S.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); html.dataset.theme = t; document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#070d18' : '#f2f6fb'; const b = document.querySelector('.thm'); b.setAttribute('aria-label', t === 'dark' ? 'Switch to light colours' : 'Switch to dark colours'); b.title = b.getAttribute('aria-label'); b.innerHTML = t === 'dark' ? SUN : MOON; };
const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.200"/><path d="M12 2.800v2.400M12 18.800v2.400M2.800 12h2.400M18.800 12h2.400M5.500 5.500l1.700 1.700M16.800 16.800l1.700 1.700M5.500 18.500l1.700-1.700M16.800 7.200l1.700-1.700"/></svg>', MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.300A8.300 8.300 0 0 1 9.700 4a8.300 8.300 0 1 0 10.300 10.300z"/></svg>';
const BIG = ['vendor/pyodide/pyodide.mjs', 'vendor/pyodide/pyodide.asm.mjs', 'vendor/pyodide/pyodide.asm.wasm', 'vendor/pyodide/python_stdlib.zip', 'vendor/pyodide/pyodide-lock.json', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', ...[1, 2, 3, 4].map(bookUrl)];
async function settings() {
  const pick = (n, L, cur) => `<div class="seg" role="group" aria-label="${n}">${L.map(([v, t]) => `<button data-${n.toLowerCase()}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
  main.innerHTML = `<h1>Settings</h1><section class="sec"><h2>Text size</h2>${pick('Size', [[1, 'Normal'], [2, 'Bigger'], [3, 'Biggest']], S.size || 1)}</section><section class="sec"><h2>Colours</h2>${pick('Theme', [['', 'Like my device'], ['light', 'Light'], ['dark', 'Dark']], S.theme)}</section>
  <section class="sec"><h2>Use it without internet</h2><p>The lessons, animations and quizzes are saved by themselves. Python and the four books are bigger, about 33 MB. Save them once, best with Wi-Fi.</p><button class="btn off">Save Python and the books</button><p class="offs" role="status"></p></section>
  <section class="sec"><h2>Put it on your phone</h2><p><b>Android, Chrome:</b> open the menu ⋮ and tap "Install app" or "Add to Home screen".<br><b>iPhone, Safari:</b> tap the share button, then "Add to Home Screen".</p><button class="btn alt inst" hidden>Install now</button></section>
  <section class="sec"><h2>Your progress</h2><p>${T.signedIn() ? 'You are signed in, so it is also saved online. You have it on every device where you sign in.' : 'It is saved only on this device, in this browser. To have it on all your devices, <a href="#/together">sign in</a>, or save it as a file and open the file there.'}</p><div class="row"><button class="btn alt ex">Save as a file</button><label class="btn alt">Open a file<input type="file" accept="application/json,.json" class="vh im"></label><button class="btn alt rs">Delete my progress</button></div></section>
  <section class="sec"><h2>About</h2><p>DSA Easy teaches data structures and algorithms in Python. The lessons come from the four books in this app; each book names its sources. There is no advertising and no tracking. You need no account; only if you sign in to learn with a partner, your progress, shared notes and messages are saved online.</p><p>Parts made by others: <a href="vendor/pdfjs/LICENSE">PDF.js</a> by Mozilla shows the books, <a href="vendor/pyodide/LICENSE">Pyodide</a> runs Python in the browser, and the font is <a href="fonts/OFL.txt">Atkinson Hyperlegible</a> by the Braille Institute.</p></section>`;
  const all = (s, f) => main.querySelectorAll(s).forEach(b => (b.onclick = () => { f(b); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); save(); look(); }));
  all('[data-size]', b => (S.size = +b.dataset.size)); all('[data-theme]', b => (S.theme = b.dataset.theme));
  const off = main.querySelector('.off'), os = main.querySelector('.offs');
  if (!('caches' in window)) { off.disabled = true; os.textContent = 'This browser cannot save files for later.'; } else {
    const missing = async () => { const o = []; for (const u of BIG) if (!(await caches.match(u))) o.push(u); return o; };
    missing().then(m => { if (!m.length) { off.disabled = true; os.textContent = 'Saved. Everything works without internet now.'; } });
    off.onclick = async () => { off.disabled = true; try { const c = await caches.open('dsa-big-1'), m = await missing(); for (const [i, u] of m.entries()) { os.textContent = `Saving file ${i + 1} of ${m.length}…`; const r = await fetch(u); if (!r.ok) throw new Error(r.status); await c.put(u, r); } os.textContent = 'Saved. Everything works without internet now.'; } catch (e) { off.disabled = false; os.textContent = 'That did not work. Check your internet and your free space, then try again.'; console.warn(e); } };
  }
  main.querySelector('.ex').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.href = u; a.download = `dsa-easy-progress-${day()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  main.querySelector('.im').onchange = async e => { try { const f = e.target.files[0]; if (!f || !confirm('Replace the progress on this device with the file?')) return; restore(await f.text()); look(); toast('Your progress is here.'); } catch (x) { toast(x instanceof SyntaxError ? 'This is not a progress file from this app.' : x.message); } e.target.value = ''; };
  main.querySelector('.rs').onclick = () => { if (confirm(T.signedIn() ? 'Delete all ticks, cards and code, here and online? You cannot undo this.' : 'Delete all ticks, cards and code on this device? You cannot undo this.')) { reset(); toast('Deleted.'); } };
  const ins = main.querySelector('.inst'); if (inst) { ins.hidden = false; ins.onclick = async () => { inst.prompt(); inst = null; ins.hidden = true; }; }
}
let inst = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; });

/* ---- router ---- */
const R = { '': [home, 'Today', 'today'], five: [five, 'DSA in five pictures', 'learn'], plan: [planPage, 'The plan', 'today'], day: [dayPage, 'Day', 'today'], learn: [learn, 'Learn', 'learn'], topic: [topic, 'Topic', 'learn'], python: [python, 'Python', 'learn'], watch: [watch, 'See it move', 'watch'], practice: [() => P.practice(main), 'Practice', 'practice'], solve: [n => P.solvePage(main, n), 'Solve', 'practice'], q: [n => P.qPage(main, n, player), 'Question', 'practice'], notes: [() => P.notes(main), 'My notes', 'practice'], questions: [() => P.questions(main), 'All questions', 'practice'], cards: [n => P.cards(main, n), 'Flashcards', 'practice'], quiz: [n => P.quiz(main, n), 'Quiz', 'practice'], tests: [n => P.tests(main, n), 'Self-tests', 'practice'], code: [() => P.playground(main), 'Python page', 'practice'], books: [() => books(main), 'Books', 'books'], book: [null, 'Book', 'books'], words: [words, 'Word list', 'today'], together: [c => together(main, c), 'Together', 'together'], search: [search, 'Search', ''], settings: [settings, 'Settings', ''] };
const pos = new Map(); let last = null, clicked = false;
history.scrollRestoration = 'manual';
addEventListener('click', e => { const a = e.target.closest?.('a[href^="#/"]'); if (a) { pos.set(location.hash, scrollY); clicked = true; if (a.getAttribute('href') === location.hash) route(); } }, true);
async function route() {
  const [k = '', ...a] = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }), r = R[k] || R[''], fromClick = clicked; clicked = false;
  if (k === 'book' && live?.book === +a[0] && main.querySelector('.pages')) { live.go(parseInt(a[1], 10) || 1); return; }
  const still = newScreen();
  clean(); main.className = ''; document.querySelectorAll('.nav a').forEach(x => (x.dataset.t === r[2] ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  try {
    const res = k === 'book' ? await (main.classList.add('wide'), reader(main, +a[0], parseInt(a[1], 10) || 1)) : await r[0](...a.filter(Boolean));
    if (!still()) { res?.destroy?.(); return; } if (res?.destroy) live = res;
  } catch (e) { if (!still()) return; console.error(e); main.innerHTML = `<h1>This page did not load</h1><p class="lead">Are you online? Pages that you opened before also work without internet.</p><button class="btn">Try again</button>`, (main.querySelector('.btn').onclick = route); }
  if (!still()) return; const h = main.querySelector('h1'); document.title = `${h ? h.textContent : r[1]} · DSA Easy`;
  main.querySelectorAll('.seg [aria-current]').forEach(x => { x.parentNode.scrollLeft = x.offsetLeft - x.parentNode.offsetLeft - 60; });
  if (k !== 'book') scrollTo(0, fromClick || last === null ? 0 : pos.get(location.hash) || 0);
  if (last !== null && k !== 'search' && !main.contains(document.activeElement)) main.focus({ preventScroll: true }); last = location.hash; html.dataset.at = last || '#/';
}
document.querySelector('.skip').onclick = e => { e.preventDefault(); main.focus(); };
addEventListener('hashchange', route);
// Progress from another device arrived: draw the lists again, but never a page where somebody is typing or watching.
addEventListener('dsa-progress', () => { if (/^(#\/?(plan|learn.*|practice|notes|questions)?)?$/.test(location.hash) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { const y = scrollY; route().then(() => scrollTo(0, y)); } }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', look);
document.body.insertAdjacentHTML('beforeend', defs); look(); route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
