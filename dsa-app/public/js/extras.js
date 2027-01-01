// Under every animation, question and topic: "I don't understand this" and a note.
// Both are saved on this device. With a partner (together.js) they can be shared and answered.
import { S, save, touch, day } from './store.js';
import { esc, toast, ago } from './ui.js';
import * as T from './together.js';

export function extras(el, ref, title, url = location.hash) {
  let openNote = false;
  const name = () => esc(T.partner()?.name || 'Your partner');
  const draw = () => {
    if (!el.isConnected) { off(); return; } if (el.contains(document.activeElement) && /TEXTAREA|INPUT/.test(document.activeElement.tagName) && document.activeElement.value) return;
    const h = S.help[ref], n = S.notes[ref], pal = T.partner(), ph = pal && T.find(pal.id, 'help', ref), pn = pal && T.find(pal.id, 'note', ref), mine = h && T.find(T.me()?.id, 'help', ref), say = id => T.replies(id).map(r => `<div class="bub ${r.by === T.me()?.id ? 'mine' : ''}"><p>${esc(r.body.text)}</p><small>${r.by === T.me()?.id ? 'You' : name()} · ${ago(r.at)}</small></div>`).join('');
    el.innerHTML = `<section class="xtra" aria-label="Your question and note"><div class="row"><button class="btn alt hp" aria-pressed="${!!h}">${h ? '✓ I understand it now' : 'I don\'t understand this'}</button><button class="btn alt nt" aria-expanded="${openNote}">${n?.x ? 'My note' : 'Write a note'}</button></div>
    ${h ? `<div class="xbox"><label><b>You marked this as not clear.</b> What exactly? (You can leave it empty.)<textarea class="hx" rows="2" maxlength="600">${esc(h.x || '')}</textarea></label><div class="row"><button class="btn sm hs">Save</button><span class="g">${pal ? `${name()} sees it and can explain it.` : 'You find it again under Practice, "Not clear yet".'}</span></div>${mine ? say(mine.id) : ''}</div>` : ''}
    ${openNote ? `<div class="xbox"><label><b>Your note</b><textarea class="nx2" rows="4" maxlength="4000" placeholder="Write it in your own words.">${esc(n?.x || '')}</textarea></label><div class="row"><button class="btn sm ns">Save the note</button><label class="ck"><input type="checkbox" class="sh" ${n?.s ? 'checked' : ''}> ${pal ? name() : 'My partner'} can read it</label></div></div>` : ''}
    ${ph && !ph.body.done ? `<div class="xbox pal"><p><b>${name()} does not understand this.</b>${ph.body.text ? ` “${esc(ph.body.text)}”` : ''}</p>${say(ph.id)}<label><span class="vh">Explain it</span><textarea class="rx" rows="3" maxlength="2000" placeholder="Explain it in easy words."></textarea></label><div class="row"><button class="btn sm rs">Send</button><button class="btn alt sm cl">Explain it in a video call</button></div></div>` : ''}
    ${pn && pn.body.text ? `<div class="xbox pal"><p><b>Note from ${name()}</b></p><p class="pre">${esc(pn.body.text)}</p></div>` : ''}</section>`;
    const $ = s => el.querySelector(s);
    $('.hp').onclick = () => { if (S.help[ref]) { delete S.help[ref]; T.drop('help', ref); toast('Good! It is off your list.'); } else { S.help[ref] = { t: title, u: url, x: '', on: day() }; T.put('help', ref, { title, url, text: '' }); } touch(); save(); draw(); };
    $('.nt').onclick = () => { openNote = !openNote; draw(); if (openNote) $('.nx2').focus(); };
    if (h) $('.hs').onclick = () => { S.help[ref].x = $('.hx').value.trim(); save(); T.put('help', ref, { title, url, text: S.help[ref].x }); document.activeElement.blur(); toast('Saved.'); draw(); };
    if (openNote) $('.ns').onclick = () => { const x = $('.nx2').value.trim(), s = $('.sh').checked; if (x) S.notes[ref] = { t: title, u: url, x, s, on: day() }; else delete S.notes[ref]; save(); if (x && s) T.put('note', ref, { title, url, text: x }); else T.drop('note', ref); document.activeElement.blur(); openNote = false; toast(x ? 'Your note is saved.' : 'The note is empty, so it is deleted.'); draw(); };
    if ($('.rs')) { $('.rs').onclick = async () => { const x = $('.rx').value.trim(); if (!x) { $('.rx').focus(); return; } if (await T.reply(ph.id, x)) { $('.rx').value = ''; document.activeElement.blur(); toast('Sent.'); draw(); } }; $('.cl').onclick = () => T.meet(title, url); }
  };
  const off = T.listen(draw); draw();
}
