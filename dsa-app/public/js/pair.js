// The page "Together": sign in, find your partner, see each other's progress, help, talk, watch videos in a call.
import { esc, data, ago, count, toast, ext, here } from './ui.js';
import { S, day } from './store.js';
import * as T from './together.js';

const EMOJI = ['🙂', '😎', '🤓', '🦊', '🐼', '🦁', '🐸', '🦉', '🌻', '🌙', '⭐', '🚀'], CHEER = ['❤️', '🔥', '👏', '💪', '🎉'], drafts = {};
const pal = () => T.partner(), pname = () => pal()?.name || 'Your partner', who = id => (id === T.me()?.id ? 'You' : pname());
// Everything from the partner goes through esc(); links become clickable only when they start with https.
const say = t => esc(t).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const keys = o => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o) : []), isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
function runOf(used) { const U = new Set(Array.isArray(used) ? used : []); let n = 0, k = U.has(day()) ? 0 : -1; while (U.has(day(k))) { n++; k--; } return n; }

// Draws a part only when it changed, and never takes away what somebody is typing.
function paint(box, html) {
  if (!box || box.was === html) return; const a = document.activeElement, k = box.contains(a) ? a.dataset.key : '', from = k && a.selectionStart, to = k && a.selectionEnd, list = box.querySelector('.msgs'), low = !list || list.scrollHeight - list.scrollTop - list.clientHeight < 60, top = list?.scrollTop, open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.d));
  box.innerHTML = html; box.was = html; box.querySelectorAll('details[data-d]').forEach(d => { if (open.has(d.dataset.d)) d.open = true; });
  box.querySelectorAll('[data-key]').forEach(i => { if (i.dataset.key in drafts) i.value = drafts[i.dataset.key]; if (i.dataset.key === k) { i.focus({ preventScroll: true }); try { i.setSelectionRange(from, to); } catch { /* not a text field */ } } });
  const now = box.querySelector('.msgs'); if (now) now.scrollTop = low ? now.scrollHeight : top;
}
const field = (key, label, hint, rows = 2, max = 2000) => `<label><span class="vh">${label}</span><textarea data-key="${key}" rows="${rows}" maxlength="${max}" placeholder="${hint}"></textarea></label>`;

/* ---- numbers ---- */
let Q = new Map(), names = new Map(), monthQ = [], vids = [], topicsN = 60;
async function facts() {
  const [q, t, p] = await Promise.all([data('questions'), data('topics'), data('python')]); Q = new Map(q.map(x => [String(x.k), x])); monthQ = q.filter(x => x.day).map(x => String(x.k)); topicsN = t.topics.length + p.length;
  names = new Map([...t.topics.map(x => [x.id, x.name]), ...p.map(c => ['py' + c.n, 'Python: ' + c.name])]);
  vids = [['Python basics', p], ['DSA topics', t.topics]].map(([n, L]) => [n, L.flatMap(x => (x.videos || []).map(v => ({ ...v, of: x.name })))]);
}
const sums = p => { const s = new Set(keys(p.solved)); return { days: keys(p.days).filter(d => +d >= 1 && +d <= 30).length, month: monthQ.filter(k => s.has(k)).length, topics: keys(p.topics).filter(k => names.has(k)).length, solved: s.size, run: runOf(p.used), today: Array.isArray(p.used) && p.used.includes(day()) }; };
const mine = () => ({ days: S.days, solved: S.solved, topics: S.topics, used: S.use, watched: S.seen });
function lately(p) {
  const L = []; for (const [k, v] of Object.entries(p.days || {})) if (isDay(v)) L.push([v, 3, `finished <a href="#/day/${esc(k)}">Day ${esc(k)}</a>`]); for (const [k, v] of Object.entries(p.topics || {})) if (isDay(v) && names.has(k)) L.push([v, 2, `knows <a href="#/${k.startsWith('py') ? 'python/' + k.slice(2) : 'topic/' + k}">${esc(names.get(k))}</a> now`]);
  for (const [k, v] of Object.entries(p.solved || {})) if (isDay(v?.on)) L.push([v.on, 1, `solved <a href="#/q/${esc(k)}">${esc(k)}. ${esc(Q.get(k)?.t || 'a question')}</a>`]);
  return L.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : b[1] - a[1]));
}
const when = d => (d === day() ? 'Today' : d === day(-1) ? 'Yesterday' : new Date(d + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));

/* ---- parts of the page ---- */
const two = (name, a, b, max) => `<div class="cmp2"><h3>${name}</h3>${[['me2', 'You', a], ['pa2', esc(pname()), b]].map(([c, n, v]) => `<div class="ln2"><span>${n}</span><span class="tr" role="img" aria-label="${n}: ${v} of ${max}"><i class="${c}" style="width:${Math.min(100, (v / max) * 100)}%"></i></span><b>${v}<small> of ${max}</small></b></div>`).join('')}</div>`;
function progress() {
  const p = pal(), q = p.progress || {}, a = sums(mine()), b = sums(q), near = Date.now() - new Date(p.seen) < 120000, d = q.days || {}, L = lately(q), E = esc(pname());
  return `<section class="card palc"><div class="ph"><span class="em" aria-hidden="true">${esc(p.emoji)}</span><div><h2>${E}</h2><p class="g">${near ? '<i class="on2"></i> In the app now' : 'Was here ' + ago(p.seen)} · ${b.today ? 'learned today ✓' : 'has not learned today yet'}${b.run > 1 ? ` · ${b.run} days in a row` : ''}</p></div><button class="btn alt sm" data-act="nudge">${b.today ? '👏 Well done!' : '👋 Time to learn!'}</button></div>
  ${two('Days of the plan', a.days, b.days, 30)}${two('Questions of the month', a.month, b.month, monthQ.length)}${two('Topics and chapters', a.topics, b.topics, topicsN)}
  <details class="ansd" data-d="all"><summary>Everything that ${E} finished</summary><h3>The 30 days</h3><div class="d30">${Array.from({ length: 30 }, (_, i) => `<span class="${d[i + 1] ? 'ok' : ''}" role="img" aria-label="Day ${i + 1}: ${d[i + 1] ? 'done' : 'open'}">${d[i + 1] ? '✓' : i + 1}</span>`).join('')}</div><h3>${count(b.solved, 'question')} solved</h3>${b.solved ? `<p class="cols2">${keys(q.solved).slice(0, 800).map(k => `<a href="#/q/${esc(k)}">${esc(k)}. ${esc(Q.get(k)?.t || '')}</a>`).join('')}</p>` : '<p class="g">None yet.</p>'}<h3>${count(b.topics, 'topic')} known</h3>${b.topics ? `<p class="cols2">${keys(q.topics).filter(k => names.has(k)).map(k => `<a href="#/${k.startsWith('py') ? 'python/' + k.slice(2) : 'topic/' + k}">${esc(names.get(k))}</a>`).join('')}</p>` : '<p class="g">None yet.</p>'}</details>
  ${L.length ? `<h3 style="margin-top:16px">What ${E} did last</h3><ul class="act2">${L.slice(0, 5).map(x => `<li><small>${when(x[0])}</small> ${x[2]}</li>`).join('')}</ul>` : ''}</section>`;
}
function call() {
  const on = T.live(pal().id), me = T.live(T.me().id), room = T.space().room;
  return `<h2>Talk and watch together</h2>${on ? `<div class="xbox pal"><p><b>${esc(pname())} is in the video call${on.body.title ? `: ${esc(on.body.title)}` : '.'}</b></p><div class="row"><button class="btn" data-act="join">Join the call</button>${on.body.video ? ext(on.body.video, 'Open the video') : ''}</div></div>` : ''}${me ? `<div class="xbox"><p><b>You started a call ${ago(me.at)}${me.body.title ? `: ${esc(me.body.title)}` : ''}.</b> ${esc(pname())} can see it.</p><div class="row"><button class="btn sm" data-act="again">Open the call</button>${me.body.video ? ext(me.body.video, 'Open the video') : ''}<button class="btn alt sm" data-act="over">The call is over</button></div></div>` : ''}
  ${on || me ? '' : `<p>A tap opens Google Meet, and ${esc(pname())} sees in the app that you are there.</p><div class="row"><button class="btn" data-act="call">Start a video call</button></div>`}
  <details class="ansd" data-d="vid"><summary>Watch a video together</summary><p>Choose a video and start the call. In Google Meet, tap <b>Share screen</b> and share the tab with the video, so you both see it at the same time.</p><div class="row"><label class="fld grow"><span class="vh">Video</span><select class="vsel">${vids.map(([n, L]) => `<optgroup label="${n}">${L.map(v => `<option value="${esc(v.u)}" data-t="${esc(v.t)}">${esc(v.of)} · ${v.l}: ${esc(v.t)}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="btn" data-act="watch">Start the call</button></div></details>
  ${room ? `<p class="g">Your room: <a href="${esc(room)}" target="_blank" rel="noopener">${esc(room.replace('https://', ''))}</a> <button class="lnk" data-act="noroom">Use another one</button></p>` : ''}`;
}
const answers = id => T.replies(id).map(r => `<div class="bub ${r.by === T.me().id ? 'mine' : ''}"><p class="pre">${say(r.body.text)}</p><small>${esc(who(r.by))} · ${ago(r.at)}${r.by === T.me().id ? ` · <button class="lnk" data-act="del" data-id="${r.id}">Delete</button>` : ''}</small></div>`).join('');
function help() {
  const H = T.all('help'), his = H.filter(x => x.by === pal().id).reverse(), my = H.filter(x => x.by === T.me().id).reverse(), E = esc(pname());
  return `<h2>Not clear yet</h2>${his.length ? `<h3>${E} needs help with</h3>${his.map(x => `<div class="xbox pal"><p><a href="${esc(x.body.url)}"><b>${esc(x.body.title)}</b></a> <small class="g">${ago(x.at)}</small></p>${x.body.text ? `<p class="pre">“${esc(x.body.text)}”</p>` : ''}${answers(x.id)}${field('re' + x.id, 'Explain it', 'Explain it in easy words.')}<div class="row"><button class="btn sm" data-act="reply" data-id="${x.id}">Send</button><button class="btn alt sm" data-act="callabout" data-id="${x.id}">Explain it in a video call</button></div></div>`).join('')}` : `<p>${E} has no open question now.</p>`}
  ${my.length ? `<h3 style="margin-top:18px">You need help with</h3>${my.map(x => `<div class="xbox"><p><a href="${esc(x.body.url)}"><b>${esc(x.body.title)}</b></a></p>${x.body.text ? `<p class="pre">“${esc(x.body.text)}”</p>` : ''}${answers(x.id) || `<p class="g">${E} has not answered yet.</p>`}</div>`).join('')}` : `<p class="g">You do not understand something? Open the question or the topic and tap "I don't understand this". ${E} sees it here.</p>`}`;
}
function notes() {
  const N = T.all('note').filter(n => n.body.text).reverse(); return `<h2>Shared notes</h2>${N.length ? N.map(n => `<div class="xbox ${n.by === pal().id ? 'pal' : ''}"><p><a href="${esc(n.body.url)}"><b>${esc(n.body.title)}</b></a> <small class="g">${esc(who(n.by))} · ${ago(n.at)}</small></p><p class="pre">${say(n.body.text)}</p></div>`).join('') : ''}<p class="g">${N.length ? 'To share another note' : 'Nothing here yet. To share a note'}, open a question or a topic, tap "Write a note" and switch on "${esc(pname())} can read it".</p>`;
}
function talk() {
  const M = T.all('msg').slice(-120); return `<h2>Messages</h2><div class="msgs" tabindex="0" role="log" aria-label="Messages">${M.length ? M.map(m => { const me = m.by === T.me().id, r = T.reactions(m.id); return `<div class="bub ${me ? 'mine' : ''}"><p class="pre">${say(m.body.text)}</p><small>${esc(who(m.by))} · ${ago(m.at)}${r.map(x => ` <span class="rc">${esc(x.body.emoji)}</span>`).join('')}${me ? ` · <button class="lnk" data-act="del" data-id="${m.id}">Delete</button>` : ''}</small>${me ? '' : `<div class="rr">${CHEER.map(e => `<button data-act="react" data-id="${m.id}" data-e="${e}" aria-label="React with ${e}" aria-pressed="${r.some(x => x.by === T.me().id && x.body.emoji === e)}">${e}</button>`).join('')}</div>`}</div>`; }).join('') : '<p class="g">No messages yet. Say hello!</p>'}</div>${field('msg', 'Your message', 'Write a message.')}<div class="row"><button class="btn sm" data-act="send">Send</button></div>`;
}
const pick = (name, e) => `<label class="fld">Your name<input type="text" class="nm" data-key="name" maxlength="24" autocomplete="given-name" value="${esc(name)}"></label><div class="ems" role="group" aria-label="Your picture">${EMOJI.map(x => `<button type="button" data-act="emoji" data-e="${x}" aria-pressed="${x === e}">${x}</button>`).join('')}</div>`;
const account = () => `<details class="ansd" data-d="acc"><summary>My name, my account and my partner</summary><div class="xbox">${pick(T.me().name, T.me().emoji)}<div class="row"><button class="btn sm" data-act="name">Save my name</button></div></div><div class="row" style="margin-top:14px">${T.space() ? `<button class="btn alt sm" data-act="leave">${pal() ? 'Stop learning together' : 'Delete this code'}</button>` : ''}<button class="btn alt sm" data-act="account">My login</button><button class="btn alt sm" data-act="out">Sign out</button><button class="btn alt sm" data-act="erase">Delete my data online</button></div><p class="g">Your partner sees: your name, your progress, what you marked as not clear, your shared notes and your messages. Your code, your other notes and your e-mail address stay private.</p></details>`;
const invite = () => { const c = T.space().code, u = `${location.origin}${location.pathname}#/together/${c}`, m = `Learn DSA with me! Open this link and sign in: ${u}`; return `<section class="card"><h2>Send this code to your partner</h2><p class="code8" aria-label="Your code: ${c.split('').join(' ')}">${c.slice(0, 4)}-${c.slice(4)}</p><div class="row"><button class="btn" data-act="share" data-m="${esc(m)}" data-u="${esc(u)}">Share the link</button><button class="btn alt" data-act="copy" data-m="${esc(u)}">Copy the link</button><a class="btn alt" href="https://wa.me/?text=${encodeURIComponent(m)}" target="_blank" rel="noopener">WhatsApp</a></div><p>Your partner opens the link, signs in and taps "Learn together". This page then changes by itself.</p><p class="g">Sent it to the wrong person? <button class="lnk" data-act="newcode">Make a new code</button></p></section><section class="card" style="margin-top:14px"><h2>Did you get a code from your partner?</h2>${joinBox()}</section>`; };
const joinBox = () => `<div class="row"><label class="fld grow"><span class="vh">Code from your partner</span><input type="text" class="cd" data-key="code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH"></label><button class="btn" data-act="join2">Learn together</button></div>`;
const WHAT = `<ul class="what"><li><b>See each other's progress:</b> days, questions and topics, side by side.</li><li><b>Help each other:</b> mark what you don't understand. Your partner sees it and explains it.</li><li><b>Share notes and messages.</b></li><li><b>Watch videos together</b> in a Google Meet call, with one tap.</li><li><b>Keep your progress safe:</b> it is saved online, and you have it on your phone and your computer.</li></ul>`;

export async function together(el, code = '') {
  const still = here(); el.innerHTML = '<h1>Together</h1><p class="lead">Loading…</p>'; await facts(); T.start(); T.close(true);
  if (/^[A-Za-z0-9-]{8,12}$/.test(code)) drafts.code = code.toUpperCase(); let shape = '', emoji = null;
  const draw = () => {
    if (!still()) return; const X = T.state, c = X.config, now = X.failed && !X.loaded ? 'fail' : !c || (c.on && !X.up) ? 'wait' : !c.on ? 'off' : !X.user ? 'out' : !X.loaded ? 'wait' : !T.me().name ? 'name' : !T.space() ? 'alone' : !pal() ? 'invite' : 'two';
    if (now !== shape) {
      shape = now; const H = h => `<h1>Together</h1>${h}`;
      if (now === 'fail') el.innerHTML = H(`<p class="lead">${esc(X.failed)}</p><button class="btn" data-act="retry">Try again</button>`);
      if (now === 'wait') el.innerHTML = H('<p class="lead">Loading your account…</p>');
      if (now === 'off') el.innerHTML = H(`<p class="lead">Two people learn better than one.</p><div class="easy"><p class="big">The login is not switched on yet.</p><p>Until then, everything else in the app works without an account.</p></div>${WHAT}`);
      if (now === 'out') el.innerHTML = H(`<p class="lead">Two people learn better than one. Sign in, and learn with your partner.</p>${drafts.code ? '<div class="easy"><p class="big">Your partner invited you! Sign in first. The code is already saved here.</p></div>' : ''}<div class="row" style="margin:18px 0"><button class="btn" data-act="in">Sign in or make an account</button></div>${WHAT}<p class="g">The app also works without an account. Then your progress stays only on this device.</p>`);
      if (now === 'name') el.innerHTML = H(`<p class="lead">How should your partner see you?</p><section class="card">${pick(T.firstName(), EMOJI[0])}<div class="row" style="margin-top:12px"><button class="btn" data-act="name">Save</button></div></section>`);
      if (now === 'alone') el.innerHTML = H(`<p class="lead">You are signed in. Now find your partner.</p><div class="two-c"><section class="card"><h2>I start</h2><p>Make a code and send it to your partner.</p><button class="btn" data-act="create">Make a code</button></section><section class="card"><h2>I have a code</h2><p>Your partner sent you a code? Put it here.</p>${joinBox()}</section></div><div class="p-acc sec"></div>`);
      if (now === 'invite') el.innerHTML = H('<div class="p-inv"></div><div class="p-acc sec"></div>');
      if (now === 'two') el.innerHTML = H('<div class="p-pro"></div><section class="sec p-call"></section><section class="sec p-help"></section><div class="two-c"><section class="sec p-talk"></section><section class="sec p-note"></section></div><div class="p-acc sec"></div>');
      el.querySelectorAll('[data-key]').forEach(i => { if (i.dataset.key in drafts) i.value = drafts[i.dataset.key]; });
    }
    if (now === 'invite') paint(el.querySelector('.p-inv'), invite());
    if (now === 'two') { for (const [k, f] of [['pro', progress], ['call', call], ['help', help], ['talk', talk], ['note', notes]]) paint(el.querySelector('.p-' + k), f()); T.looked(); }
    if (['alone', 'invite', 'two'].includes(now)) paint(el.querySelector('.p-acc'), account());
  };
  const val = k => (drafts[k] ?? el.querySelector(`[data-key="${k}"]`)?.value ?? '').trim(), clear = k => { delete drafts[k]; const i = el.querySelector(`[data-key="${k}"]`); if (i) i.value = ''; };
  const redo = async r => { if (r) await T.pull(true); return r; };
  const ACT = {
    retry: () => { T.state.failed = ''; shape = ''; if (T.signedIn()) T.pull(true); else T.start(); draw(); }, in: T.signIn, account: T.account, out: T.signOut,
    emoji: b => { emoji = b.dataset.e; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    name: async () => { const name = val('name') || T.me().name; if (!name) { el.querySelector('.nm').focus(); return; } if (await T.act('profile', { name, emoji: emoji || (EMOJI.includes(T.me().emoji) ? T.me().emoji : EMOJI[0]) })) { clear('name'); document.activeElement?.blur(); toast('Saved.'); await T.pull(true); } },
    create: async () => redo(await T.act('create')), newcode: async () => { if (confirm('The old code will stop working. Make a new one?')) await redo(await T.act('newcode')); },
    join2: async () => { const c = val('code'); if (!c) { el.querySelector('.cd').focus(); return; } const r = await T.act('join', { code: c }); if (r) { clear('code'); if (location.hash !== '#/together') history.replaceState(null, '', '#/together'); await T.pull(true); toast('You learn together now!'); } },
    share: async b => { if (navigator.share) { try { await navigator.share({ text: b.dataset.m }); } catch { /* closed */ } } else ACT.copy(b); }, copy: async b => { const t = b.dataset.u || b.dataset.m; try { await navigator.clipboard.writeText(t); toast('Copied. Now send it to your partner.'); } catch { prompt('Copy this link:', t); } },
    nudge: async b => { b.disabled = true; if (await T.message(b.textContent.trim())) toast(`${pname()} gets your message.`); b.disabled = false; },
    send: async b => { const t = val('msg'); if (!t) { el.querySelector('[data-key=msg]').focus(); return; } b.disabled = true; if (await T.message(t)) { clear('msg'); draw(); } b.disabled = false; },
    reply: async b => { const k = 're' + b.dataset.id, t = val(k); if (!t) { el.querySelector(`[data-key="${k}"]`).focus(); return; } b.disabled = true; if (await T.reply(b.dataset.id, t)) { clear(k); toast('Sent.'); draw(); } b.disabled = false; },
    react: b => (b.getAttribute('aria-pressed') === 'true' ? T.drop('react', 'r' + b.dataset.id) : T.react(b.dataset.id, b.dataset.e)), del: b => T.remove(b.dataset.id),
    call: () => T.meet(), callabout: b => { const x = T.state.items.get(b.dataset.id); if (x) T.meet(x.body.title, x.body.url); }, join: () => T.join(), again: () => T.again(), over: () => T.over(),
    watch: () => { const o = el.querySelector('.vsel').selectedOptions[0]; T.meet(o.dataset.t, '', o.value); }, noroom: async () => { const r = await T.act('room', { room: '' }); if (r) { T.space().room = null; draw(); toast('The next call makes a new room.'); } },
    leave: async () => { if (confirm(pal() ? 'Stop learning together? Your messages and shared notes are deleted for both. Your progress stays.' : 'Delete this code?')) await redo(await T.act('leave')); },
    erase: async () => { if (confirm('Delete everything that is saved online: your progress, messages and notes? What is on this device stays. Then you are signed out.') && (await T.act('erase'))) await T.forget(); },
  };
  const click = e => { const b = e.target.closest('[data-act]'); if (b && el.contains(b)) { const r = ACT[b.dataset.act]?.(b); r?.catch?.(x => { console.error(x); toast('That did not work. Please try again.'); }); } }, type = e => { const k = e.target.dataset?.key; if (k) drafts[k] = e.target.value; };
  const key = e => { if (e.key !== 'Enter' || e.isComposing) return; const k = e.target.dataset?.key; if (k === 'code') ACT.join2(); else if (k === 'name') ACT.name(); else if (k === 'msg' && (e.ctrlKey || e.metaKey)) el.querySelector('[data-act=send]').click(); };
  el.addEventListener('click', click); el.addEventListener('input', type); el.addEventListener('keydown', key); const off = T.listen(draw), t = setInterval(draw, 30000); draw();
  return { destroy: () => { off(); clearInterval(t); T.close(false); el.removeEventListener('click', click); el.removeEventListener('input', type); el.removeEventListener('keydown', key); } };
}

/* ---- seen everywhere in the app ---- */
// One line about the partner on the page "Today".
export function homeLine(box) {
  facts().then(() => draw()).catch(() => {});
  const draw = () => { if (!box.isConnected) { off(); return; } if (!monthQ.length) return; const p = pal(); if (!p) { box.innerHTML = ''; return; } const b = sums(p.progress || {}), n = T.fresh(); box.innerHTML = `<a class="card qlink" href="#/together"><span><b>${esc(p.emoji)} ${esc(pname())}: ${b.days} of 30 days, ${count(b.solved, 'question')}</b><small>${b.today ? 'Learned today ✓' : 'Has not learned today yet'}${n ? ` · ${count(n, 'new thing')} for you` : ''}</small></span><span aria-hidden="true">›</span></a>`; }; const off = T.listen(draw);
}
let hidden = 0;
function everywhere() {
  const n = T.fresh(), a = document.querySelector('.nav [data-t=together]'), p = pal(), w = p && T.live(p.id); document.documentElement.toggleAttribute('data-pair', !!p);
  let d = a.querySelector('.dot2'); if (n && !d) { d = document.createElement('i'); d.className = 'dot2'; a.append(d); } if (d) { d.hidden = !n; d.textContent = n > 9 ? '9+' : n || ''; } a.setAttribute('aria-label', n ? `Together, ${n} new` : 'Together');
  let c = document.querySelector('.callb'); if (!w || w.seq <= hidden) { c?.remove(); return; } if (!c) { c = document.createElement('div'); c.className = 'callb'; c.setAttribute('role', 'status'); document.querySelector('main').before(c); }
  if (+c.dataset.s === w.seq) return; c.dataset.s = w.seq; c.innerHTML = `<p><b>${esc(pname())} is in a video call${w.body.title ? ':' : ''}</b> ${esc(w.body.title || '')}</p><div class="row"><button class="btn sm j">Join</button>${w.body.video ? ext(w.body.video, 'Video') : w.body.url ? `<a href="${esc(w.body.url)}">Open the page</a>` : ''}<button class="ib x" aria-label="Close this message">✕</button></div>`; c.querySelector('.j').onclick = () => T.join(); c.querySelector('.x').onclick = () => { hidden = w.seq; c.remove(); };
}
T.listen(everywhere); everywhere();
// "Watch together" next to every video.
document.addEventListener('click', e => { const b = e.target.closest?.('[data-wt]'); if (b) T.meet(b.dataset.n, '', b.dataset.wt); });
