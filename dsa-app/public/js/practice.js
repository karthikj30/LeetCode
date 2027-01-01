// Practice: solve questions with tests, flashcards, quizzes, the big question list.
import { esc, data, lv, ext, back, shuffle, count, toast } from './ui.js';
import { S, save, solve, dueQuestions, card, dueCards, day, touch } from './store.js';
import { editor, busy, errorHtml, runFree } from './editor.js';
import { py, hl } from './draw.js';
import { question, canSolve, playable } from './question.js';
import { extras } from './extras.js';
export { canSolve };
import * as Py from './python.js';

const NOTE = { ll: 'In the tests, a list like [1, 2, 3] means a linked list: 1 → 2 → 3. Your function gets the first box, a ListNode with .val and .next. ListNode is ready to use.', lls: 'In the tests, [[1, 4], [1, 3]] means two linked lists. Your function gets a list of first boxes. ListNode with .val and .next is ready to use.', rand: 'In the tests, [7, None] means a box with the value 7 and a random arrow to nothing; [13, 0] has a random arrow to the box in place 0. Your function gets the first box with .val, .next and .random. Use ListNode(value) for new boxes.', cross: 'Your function gets the first boxes of two linked lists. At some box they run together. Give back that box itself. ListNode with .val and .next is ready to use.', at: 'Your function gets one box in the middle of a linked list, with .val and .next. It gives back nothing; the list itself changes.', cycle: 'Your function gets the first box, a ListNode with .val and .next. ListNode is ready to use.', tree: 'In the tests, a tree is written level by level. None means: no node here. Your function gets the top node, a TreeNode with .val, .left and .right. TreeNode is ready to use.', graph: 'In the tests, the first list has the neighbours of node 1, the second list those of node 2, and so on. Your function gets node 1. The class Node(val) is ready to use.' };
const call = (s, t) => {
  if (s.args && s.args[0] === 'cross') return `first list ${py([...t[0][0], ...t[0][2]])}, second list ${py([...t[0][1], ...t[0][2]])}\nboth share ${py(t[0][2])}\n→ ${py(t[1])}`;
  if (s.ret === 'class') return t[0][0].map((f, i) => `${i ? 'x.' : 'x = '}${f}(${t[0][1][i].map(v => py(v)).join(', ')})${i && t[1][i] !== null ? '  # ' + py(t[1][i]) : ''}`).join('\n');
  if (s.args && s.args[0] === 'cycle') return `list ${py(t[0][0])}, the last box points to ${t[0][1] < 0 ? 'nothing' : 'place ' + t[0][1]}\n→ ${py(t[1])}`;
  return `${s.fn}(${t[0].map((v, i) => `${s.names[i] ? s.names[i] + ' = ' : ''}${py(v)}`).join(', ')})\n→ ${py(t[1])}`;
};
const qmap = async () => new Map((await data('questions')).map(q => [String(q.k), q]));
export const qrow = (q, can, o = {}) => {
  const done = S.solved[q.k], t = `${typeof q.k === 'number' ? q.k + '. ' : ''}${esc(q.t)}`, own = can.has(String(q.k));
  return `<li><div class="it"><button class="chk" role="checkbox" aria-checked="${!!done}" data-q="${esc(q.k)}" aria-label="${esc(q.t)} solved">✓</button><span class="tx">${own ? `<a href="#/${o.min ? 'solve' : 'q'}/${q.k}"><b>${t}</b></a>` : q.u ? ext(q.u, `<b>${t}</b>`) : `<b>${t}</b>`}<small>${[o.min ? o.min + ' minutes' : q.day ? 'Day ' + q.day : q.wk ? 'Week ' + q.wk : '', q.co || `in ${q.l.length} of 7 lists`, own ? 'animation and tests' : '', q.paid ? 'needs a paid LeetCode account' : '', q.u ? '' : 'no link known'].filter(Boolean).join(' · ')}</small></span>${lv(q.d)}</div></li>`;
};
export function ticks(root) { root.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; const k = b.dataset.q; if (S.solved[k]) { delete S.solved[k]; save(); } else { solve(k); toast('Solved. It comes back in 2 days.'); } b.setAttribute('aria-checked', !!S.solved[k]); }); }

export async function practice(el) {
  const [Q, can, T] = await Promise.all([data('questions'), canSolve(), data('topics')]);
  const plan = await data('plan'), M = new Map(Q.map(q => [q.k, q])), due = dueQuestions(), dc = dueCards().length, mine = plan.days.flatMap(d => d.s.map(([n]) => n)), done = mine.filter(k => S.solved[k]).length, all = [...can].filter(k => S.solved[k]).length;
  el.innerHTML = `<h1>Practice</h1><p class="lead">First try it alone. After 20 minutes without an idea, open the hint.</p>
  ${due.length ? `<section class="sec"><h2>Solve again today</h2><ul class="list">${due.map(k => M.get(isNaN(k) ? k : +k)).filter(Boolean).map(q => qrow(q, can)).join('')}</ul></section>` : ''}
  ${Object.keys(S.help).length ? `<section class="sec"><h2>Not clear yet</h2><p>You marked these. Look at one of them again today.</p><ul class="list">${Object.values(S.help).map(h => `<li><a class="it" href="${esc(h.u)}"><span class="tx"><b>${esc(h.t)}</b><small>${h.x ? esc(h.x) : 'since ' + esc(h.on)}</small></span></a></li>`).join('')}</ul></section>` : ''}
  <section class="sec"><h2>Train your memory</h2><ul class="list">
   <li><a class="it" href="#/cards"><span class="tx"><b>Flashcards</b><small>${dc ? `${count(dc, 'card')} to look at today` : `${T.topics.reduce((n, t) => n + (t.cards || []).length, 0)} cards, sorted by topic`}</small></span></a></li>
   <li><a class="it" href="#/quiz"><span class="tx"><b>Quiz</b><small>Three to five short questions for each topic, or a mix</small></span></a></li>
   <li><a class="it" href="#/tests"><span class="tx"><b>Weekly self-tests</b><small>One for each week, with answers</small></span></a></li>
   <li><a class="it" href="#/code"><span class="tx"><b>Empty Python page</b><small>Write and run your own code</small></span></a></li>${Object.keys(S.notes).length ? `<li><a class="it" href="#/notes"><span class="tx"><b>My notes</b><small>${count(Object.keys(S.notes).length, 'note')}</small></span></a></li>` : ''}</ul></section>
  <section class="sec"><h2>Your 45 questions for month 1</h2><p>${done} of 45 solved. You solve them here in the app, with real Python and tests.</p><div class="bar"><i style="width:${(done / 45) * 100}%"></i></div>
  ${[1, 2, 3, 4, 5].map(w => { const L = plan.days.filter(d => d.wk === w).flatMap(d => d.s.map(([n]) => M.get(n))); return L.length ? `<h3 style="margin-top:22px">${w < 5 ? 'Week ' + w : 'Mixed test'}</h3><ul class="list">${L.map(q => qrow(q, can)).join('')}</ul>` : ''; }).join('')}</section>
  <section class="sec"><h2>All ${Q.length} questions</h2><p>${can.size} of them are LeetCode questions with an easy explanation, an animation and tests here in the app. You solved ${all}. The questions in most of your lists come first.</p><a class="btn alt" href="#/questions">Open the big list</a></section>`;
  ticks(el);
}

// How the work grows, in easy words.
const GROW = [[/^1$/, 'always the same, no matter how many numbers there are'], [/^1 on average/, 'usually the same, no matter how many numbers there are'], [/^(32|81)$/, 'always the same small amount'], [/^26$|^all letters$|^different letters$/, 'grows with the letters only'], [/^log² n$|^log /, 'twice as many numbers: only one or a few steps more'], [/^n$|^nodes$|^length$|^letters$/, 'twice as many: twice the amount'], [/^n log n/, 'twice as many: a little more than twice the amount'], [/^n log/, 'twice as many: about twice the amount'], [/^n²|^cuts²/, 'twice as many: 4 times the amount'], [/^n³|^cuts³/, 'twice as many: 8 times the amount'], [/^n⁴/, 'twice as many: 16 times the amount'], [/2ⁿ/, 'one more: twice the amount'], [/4ⁿ/, 'one more: about 4 times the amount'], [/n!/, 'grows extremely fast, so only small inputs work'], [/^height$/, 'as high as the tree: small for a bushy tree, big for a thin one'], [/^k$/, 'grows with k only'], [/^nodes \+|^n \+ |^a \+|^s \+|^m \+|^rows \+|^courses|^len\(a\) \+/, 'each part is looked at about once'], [/^rows × cols$/, 'each cell of the grid is used about once'], [/^(a|s|x|n|amount|len\(a\)) × /, 'one box for each pair, like a table']];
const grow = s => (GROW.find(([r]) => r.test(s)) || [, ''])[1];
const LN = { B75: 'Blind 75', N150: 'NeetCode 150', A2Z: 'Striver A2Z', AC: 'Apna College', REV: 'Reverse Order Guide', PY: 'DSA in Python', CH: 'Code Harmony' };
const head = (q, n, tab, T) => `${back('#/questions', 'All questions')}<h1>${q.k}. ${esc(q.t)}</h1><div class="row" style="margin:10px 0 0">${lv(q.d)}${T ? `<a class="tag" href="#/topic/${T.id}">${esc(T.name)}</a>` : ''}${q.day ? `<a class="tag" href="#/day/${q.day}">Day ${q.day}</a>` : ''}${S.solved[n] ? '<span class="tag">Solved before</span>' : ''}</div><nav class="seg" aria-label="Parts of this page"><a href="#/q/${n}" ${tab ? '' : 'aria-current="page"'}>See how it works</a><a href="#/solve/${n}" ${tab ? 'aria-current="page"' : ''}>Solve it yourself</a></nav>`;
const load = async n => { const [s, M, D] = await Promise.all([question(n), qmap(), data('topics')]), q = M.get(n); return s && q ? { s, q, D, M, T: D.topics.find(t => t.id === q.c || t.id === q.g) } : null; };
const full = q => (q.u ? `The full question: ${ext(q.u, q.u.includes('leetcode') ? 'LeetCode' : q.u.includes('neetcode') ? 'NeetCode, free' : 'website')}${q.paid ? ' (LeetCode itself wants a paid account for this one)' : ''}.` : '');

// One question: the task, the idea, the animation, one line to remember.
export async function qPage(el, n, play) {
  const X = await load(n); if (!X) { location.replace('#/questions'); return; } const { s, q, T, M } = X, L = [...M.values()].filter(x => x.g === q.g && typeof x.k === 'number'), nx = L[L.findIndex(x => x.k === q.k) + 1];
  const src = playable(s, q.t); el.classList.add('wide');
  el.innerHTML = `${head(q, n, 0, T)}<p class="lead">${esc(s.task)}</p>
  <div class="easy"><p class="big">${esc(s.idea)}</p></div><div class="px"></div>
  <h2 style="margin-top:30px">One line to remember</h2><div class="trick">${esc(s.key || s.idea)}</div>
  <div class="two-c"><section><h2>Example</h2><div class="term">${esc(call(s, s.tests[0]))}</div></section><section><h2>How much work is it?</h2><dl class="cost"><dt>Steps</dt><dd><b>${esc(s.O[0])}</b>${grow(s.O[0]) ? `<small>${grow(s.O[0])}</small>` : ''}</dd><dt>Extra memory</dt><dd><b>${esc(s.O[1])}</b>${grow(s.O[1]) ? `<small>${grow(s.O[1])}</small>` : ''}</dd></dl></section></div>
  <div class="xt"></div>
  <div class="row" style="margin-top:26px"><a class="btn" href="#/solve/${n}">Now solve it yourself</a>${nx ? `<a class="btn alt" href="#/q/${nx.k}">Next: ${esc(nx.t)}</a>` : ''}</div><p class="g" style="margin-top:18px">${q.co ? `From the company pages of book 4: ${esc(q.co)}` : `In ${q.l.length} of your 7 lists: ${q.l.map(x => LN[x] || x).join(', ')}`}. ${full(q)}</p>`;
  play(el.querySelector('.px'), Object.assign(src, { id: 'q' + n })); extras(el.querySelector('.xt'), 'q' + n, `${q.k}. ${q.t}`, `#/q/${n}`);
}

export async function solvePage(el, n) {
  const X = await load(n); if (!X) { location.replace('#/questions'); return; } const { s, q, T } = X, ks = s.args || [], note = [...new Set(ks.filter(Boolean))].map(k => NOTE[k]).filter(Boolean).join(' ');
  el.innerHTML = `${head(q, n, 1, T)}<p class="lead">${esc(s.task)}</p>${note ? `<p class="g">${esc(note)}</p>` : ''}
  <h3>Example</h3><div class="term">${esc(call(s, s.tests[0]))}</div>
  <div class="edx"></div><div class="row"><button class="btn go">Run the tests</button><button class="btn alt em">Empty editor</button></div><div class="outx" role="status"></div>
  <details class="card ansd" style="margin-top:18px"><summary>Hint</summary><p>${esc(q.h || s.idea)}</p></details>
  <details class="card ansd"><summary>Show one good solution</summary><p>Read it, close it, and write it again from an empty editor. The <a href="#/q/${n}">animation</a> shows every step of it.</p><pre class="les" style="overflow-x:auto">${s.sol.split('\n').map(hl).join('\n')}</pre></details>
  <div class="xt"></div><p class="g">${full(q)}${q.u && q.u.includes('leetcode') ? ' LeetCode may use other names for the function.' : ''}</p>`;
  extras(el.querySelector('.xt'), 'q' + n, `${q.k}. ${q.t}`, `#/q/${n}`);
  const ed = editor(el.querySelector('.edx'), { code: S.code[n] ?? s.start, onInput: v => { S.code[n] = v; save(); } }), go = el.querySelector('.go'), out = el.querySelector('.outx');
  el.querySelector('.em').onclick = () => { if (ed.value !== s.start && !confirm('Delete your code for this question and start again?')) return; ed.value = s.start; out.innerHTML = ''; };
  go.onclick = async () => {
    // Another name for the function is fine, as long as there is only one.
    const own = [...ed.value.matchAll(/^(?:def|class) +(\w+)/gm)].map(m => m[1]), fn = !own.includes(s.fn) && own.length === 1 ? own[0] : s.fn;
    const r = await busy(go, out, () => Py.run(ed.value, { fn, args: s.args, ret: s.ret, cmp: s.cmp, check: s.check, tests: s.tests })); if (!r) return; touch();
    if (r.error) { out.innerHTML = `<div class="term">${esc(r.out || '')}${errorHtml(r)}</div>`; return; }
    const good = r.tests.filter(t => t.ok).length, all = good === r.tests.length;
    if (all) { solve(n); }
    out.innerHTML = `<h3 style="margin-top:14px">${all ? `All ${r.tests.length} tests passed. Well done!` : `${good} of ${r.tests.length} tests passed`}</h3>${all ? `<p>${S.solved[n].due ? `Solve it again on ${S.solved[n].due === day(2) ? 'the day after tomorrow' : esc(S.solved[n].due)}. The app reminds you.` : 'You solved it three times. It stays in your head now.'}</p>` : '<p>Look at the first wrong test. Go through your code with these numbers on paper.</p>'}
     ${r.tests.map((t, i) => `<div class="tst ${t.ok ? 'ok' : 'no'}"><b>${t.ok ? '✓ Right' : '✗ Not yet'}: test ${i + 1}</b>${t.ok ? '' : `<dl><dt>Input</dt><dd>${t.args.map(esc).join(', ')}</dd><dt>Should be</dt><dd>${esc(t.want)}</dd><dt>${t.error ? 'Error' : 'Your answer'}</dt><dd>${t.error ? (t.line ? `Line ${t.line}: ` : '') + esc(t.error) : esc(t.got)}</dd></dl>`}</div>`).join('')}${r.out ? `<h3>What you printed</h3><div class="term">${esc(r.out)}</div>` : ''}`;
  };
}

export async function questions(el) {
  const [Q, can, T] = await Promise.all([data('questions'), canSolve(), data('topics')]); let n = 60;
  el.innerHTML = `${back('#/practice', 'Practice')}<h1>All ${Q.length} questions</h1><p class="lead">Seven lists in one, without repeats, and ${Q.filter(q => q.co).length} more that companies often ask. A question that is in more lists is more important.</p>
  <div class="row" style="margin:14px 0"><label style="flex:1 1 220px"><span class="vh">Search</span><input type="search" placeholder="Name or number"></label><label><span class="vh">Topic</span><select class="t"><option value="">All topics</option>${T.topics.filter(t => Q.some(q => q.g === t.id)).map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><label><span class="vh">Level</span><select class="d"><option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></select></label><label><span class="vh">Which</span><select class="w"><option value="">All lists</option><option value="B75">Blind 75</option><option value="N150">NeetCode 150</option><option value="A2Z">Striver</option><option value="AC">Apna College</option><option value="co">Often asked by companies</option><option value="open">Not solved yet</option><option value="done">Solved</option></select></label></div><p class="n" role="status"></p><ul class="list"></ul><button class="btn alt more">Show more</button>`;
  const $ = s => el.querySelector(s), draw = () => {
    const s = $('input').value.trim().toLowerCase(), t = $('.t').value, d = $('.d').value, w = $('.w').value;
    const L = Q.filter(q => (!s || q.t.toLowerCase().includes(s) || String(q.k) === s) && (!t || q.g === t) && (!d || q.d === d) && (!w || (w === 'open' ? !S.solved[q.k] : w === 'done' ? S.solved[q.k] : w === 'co' ? q.co : q.l.includes(w))));
    $('.n').textContent = L.length ? count(L.length, 'question') : 'Nothing found. Try a shorter word.'; $('.list').innerHTML = L.slice(0, n).map(q => qrow(q, can)).join(''); $('.more').hidden = L.length <= n;
  };
  el.querySelectorAll('input,select').forEach(x => (x.oninput = () => { n = 60; draw(); })); $('.more').onclick = () => { n += 100; draw(); }; ticks(el); draw();
}

export function cardsPlay(el, L, end) {
  let q = [...L], good = 0, seen = 0; const total = L.length;
  const next = () => {
    if (!q.length) { el.innerHTML = `<div class="easy"><p class="big">Finished! ${good} of ${count(seen, 'answer')} right.</p><p>The app shows each card again when it is time.</p></div>`; end && end(); return; }
    const c = q[0]; el.innerHTML = `<p class="g">${count(q.length, 'card')} left${total > 9 ? ` of ${total}` : ''}</p><button class="fc" aria-expanded="false"><span>${c.q}<small>Say the answer out loud. Then tap the card.</small></span></button><div class="row" hidden><button class="btn yes">I knew it</button><button class="btn alt no">Not yet</button></div>`;
    const b = el.querySelector('.fc'), r = el.querySelector('.row');
    b.onclick = () => { b.classList.add('op'); b.setAttribute('aria-expanded', 'true'); b.innerHTML = `<span><small style="margin:0 0 12px">${c.q}</small><span class="a">${c.a}</span></span>`; r.hidden = false; el.querySelector('.yes').focus(); b.onclick = null; };
    el.querySelector('.yes').onclick = () => { card(c.id, true); good++; seen++; q.shift(); next(); }; el.querySelector('.no').onclick = () => { card(c.id, false); seen++; q.push(q.shift()); next(); };
  }; next();
}
export const cardsOf = t => (t.cards || []).map(([q, a], i) => ({ id: `${t.id}:${i}`, q, a }));
export async function cards(el, id) {
  const T = (await data('topics')).topics.filter(t => t.cards), due = new Set(dueCards());
  if (id) { const t = T.find(x => x.id === id), L = id === 'due' ? shuffle(T.flatMap(cardsOf).filter(c => due.has(c.id))) : t ? cardsOf(t) : []; el.innerHTML = `${back('#/cards', 'Flashcards')}<h1>${id === 'due' ? 'Cards for today' : esc(t?.name || 'Flashcards')}</h1><div class="z"></div>`; cardsPlay(el.querySelector('.z'), L); return; }
  el.innerHTML = `${back('#/practice', 'Practice')}<h1>Flashcards</h1><p class="lead">Say the answer first, then turn the card. A card that you know comes back later: after 1, 2, 7, 14 and 30 days.</p>${due.size ? `<a class="btn" href="#/cards/due">Start with ${count(due.size, 'card')} for today</a>` : ''}
  <ul class="list">${T.map(t => { const k = cardsOf(t).filter(c => S.cards[c.id]?.b > 0).length; return `<li><a class="it" href="#/cards/${t.id}"><span class="tx"><b>${esc(t.name)}</b><small>${t.cards.length} cards · you know ${k}</small></span></a></li>`; }).join('')}</ul>`;
}

export function quizPlay(el, L, end) {
  let i = 0, good = 0;
  const next = () => {
    if (i === L.length) { el.innerHTML = `<div class="easy"><p class="big">${good} of ${L.length} right.</p><p>${good === L.length ? 'Perfect. You can go on.' : good * 2 >= L.length ? 'Good. Read the idea again where you were wrong, then try once more.' : 'Look at the easy idea and the animation again. Then try once more.'}</p><button class="btn again">Try again</button></div>`; el.querySelector('.again').onclick = () => { i = good = 0; next(); }; end && end(good, L.length); return; }
    const [q, r, w, why] = L[i], O = shuffle([r, ...w]);
    el.innerHTML = `<p class="g">Question ${i + 1} of ${L.length}</p><fieldset class="qz"><legend>${q}</legend>${O.map((o, k) => `<button class="op" data-k="${k}"><span>${o}</span></button>`).join('')}</fieldset><div aria-live="polite" class="res"></div>`;
    el.querySelectorAll('.op').forEach((b, k) => (b.onclick = () => {
      const ok = O[k] === r; if (ok) good++; el.querySelectorAll('.op').forEach((x, j) => { x.disabled = true; if (O[j] === r) { x.classList.add('yes'); x.insertAdjacentHTML('beforeend', '<em>✓ Right</em>'); } else if (j === k) { x.classList.add('no'); x.insertAdjacentHTML('beforeend', '<em>✗ No</em>'); } });
      el.querySelector('.res').innerHTML = `<div class="why">${ok ? '<b>Right.</b>' : '<b>Not this one.</b>'} ${why}</div><button class="btn nx">${i + 1 < L.length ? 'Next question' : 'See the result'}</button>`; el.querySelector('.nx').onclick = () => { i++; next(); }; el.querySelector('.nx').focus({ preventScroll: true });
    }));
  }; next();
}
export async function quiz(el, id) {
  const [Q, D] = await Promise.all([data('quiz'), data('topics')]);
  if (id) {
    const t = D.topics.find(x => x.id === id); let L = Q[id];
    if (id === 'mix') { const known = D.topics.filter(x => S.topics[x.id] || S.quiz[x.id]), P = (known.length > 2 ? known : D.topics.slice(0, 5)).flatMap(x => Q[x.id]); L = shuffle(P).slice(0, 10); }
    if (!L) { location.replace('#/quiz'); return; }
    el.innerHTML = `${back('#/quiz', 'Quiz')}<h1>${id === 'mix' ? 'Mixed quiz' : 'Quiz: ' + esc(t.name)}</h1><div class="z"></div>`; quizPlay(el.querySelector('.z'), L, (g, n) => { if (id !== 'mix') { S.quiz[id] = Math.max(S.quiz[id] || 0, g); } touch(); save(); }); return;
  }
  el.innerHTML = `${back('#/practice', 'Practice')}<h1>Quiz</h1><p class="lead">Short questions about the idea, not about long code.</p><a class="btn" href="#/quiz/mix">Mixed quiz, 10 questions</a><ul class="list">${D.topics.map(t => `<li><a class="it" href="#/quiz/${t.id}"><span class="chk ${S.quiz[t.id] === Q[t.id].length ? 'ok' : ''}" aria-hidden="true">✓</span><span class="tx"><b>${esc(t.name)}</b><small>${Q[t.id].length} questions${t.id in S.quiz ? ` · your best: ${S.quiz[t.id]}` : ''}</small></span></a></li>`).join('')}</ul>`;
}

export async function tests(el, n) {
  const s = await data('selftests'), an = s.an.split(/(?=<h3>)/).slice(1);
  if (n && s.tests[n - 1]) {
    el.innerHTML = `${back('#/tests', 'Self-tests')}<h1>Self-test ${n}</h1><p class="lead">Take 30 minutes, paper and an empty Python page. Do not look anything up.</p><div class="les">${s.tests[n - 1].replace(/<h3>.*?<\/h3>/, '')}</div><p><a href="#/code">Open an empty Python page</a></p><details class="card ansd"><summary>Show the answers</summary><div class="les">${an[n - 1].replace(/<h3>.*?<\/h3>/, '')}</div></details>`; return;
  }
  el.innerHTML = `${back('#/practice', 'Practice')}<h1>Weekly self-tests</h1><p class="lead">At the end of each week you find out what you really know.</p><ul class="list">${[7, 14, 21, 28].map((d, i) => `<li><a class="it" href="#/tests/${i + 1}"><span class="tx"><b>Self-test ${i + 1}</b><small>Day ${d}</small></span></a></li>`).join('')}</ul>`;
}

export function notes(el) {
  const L = Object.values(S.notes); el.innerHTML = `${back('#/practice', 'Practice')}<h1>My notes</h1>${L.length ? `<ul class="list">${L.map(n => `<li><a class="it" href="${esc(n.u)}"><span class="tx"><b>${esc(n.t)}</b><small class="pre">${esc(n.x)}</small></span>${n.s ? '<span class="tag">shared</span>' : ''}</a></li>`).join('')}</ul>` : '<p class="lead">No notes yet. Under every animation and question there is a button "Write a note".</p>'}`;
}

export function playground(el) {
  const DEF = '# Write Python here and press Run.\nnames = ["Ana", "Ben", "Cem"]\nfor i, name in enumerate(names):\n    print(i, name)\n';
  el.innerHTML = `<h1>Your Python page</h1><p>Your code stays on this device. <b>input()</b> does not work here, so write the value into the code.</p><div class="edx"></div><div class="row"><button class="btn go">Run</button><button class="btn alt cl">Empty the page</button></div><div class="outx"></div>`;
  const ed = editor(el.querySelector('.edx'), { code: S.code.free ?? DEF, onInput: v => { S.code.free = v; save(); } }), go = el.querySelector('.go');
  go.onclick = () => runFree(go, el.querySelector('.outx'), ed.value); el.querySelector('.cl').onclick = () => { if (!ed.value.trim() || confirm('Delete everything on this page?')) { ed.value = ''; ed.focus(); } };
  Py.start().catch(() => {});
}
