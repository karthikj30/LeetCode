// A small code editor with a Run button. Python itself starts only when it is needed.
import { esc, toast } from './ui.js';
import * as Py from './python.js';
const KEYS = [['⇥', '    '], [':', ':'], ['( )', '()'], ['[ ]', '[]'], ['=', ' = '], ['" "', '""'], ['_', '_'], ['<', '<'], ['>', '>']];
export function editor(el, { code, label = 'Your Python code', onInput }) {
  el.innerHTML = `<div class="ed-w"><div class="ln" aria-hidden="true"></div><textarea aria-label="${esc(label)}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div><div class="row keys" hidden>${KEYS.map(([t], i) => `<button type="button" class="btn alt sm" data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
  const t = el.querySelector('textarea'), ln = el.querySelector('.ln'), keys = el.querySelector('.keys');
  if (matchMedia('(pointer: coarse)').matches) keys.hidden = false;
  const fit = () => { const n = t.value.split('\n').length; ln.textContent = Array.from({ length: Math.max(n, 1) }, (_, i) => i + 1).join('\n'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  const put = (s, backBy = 0) => { t.focus(); t.setRangeText(s, t.selectionStart, t.selectionEnd, 'end'); if (backBy) t.selectionStart = t.selectionEnd = t.selectionEnd - backBy; t.dispatchEvent(new Event('input')); };
  let leave = false;
  t.value = code; t.addEventListener('input', () => { fit(); onInput && onInput(t.value); });
  t.addEventListener('keydown', e => {
    if (e.key === 'Escape') { leave = true; return; }
    if (e.key === 'Tab' && !leave && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const s = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, z = t.selectionEnd, block = t.value.slice(s, z);
      if (e.shiftKey || block.includes('\n')) { const n = e.shiftKey ? block.replace(/^ {1,4}/gm, '') : block.replace(/^/gm, '    '); t.setRangeText(n, s, z, block.includes('\n') ? 'select' : 'end'); t.dispatchEvent(new Event('input')); } else put('    ');
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.isComposing) {
      const s = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, line = t.value.slice(s, t.selectionStart), ind = line.match(/^ */)[0];
      e.preventDefault(); put('\n' + ind + (/:\s*(#.*)?$/.test(line) ? '    ' : ''));
    }
    if (e.key !== 'Shift') leave = false;
  });
  keys.onclick = e => { const b = e.target.closest('button'); if (b) { const s = KEYS[b.dataset.i][1]; put(s, /^(\(\)|\[\]|"")$/.test(s) ? 1 : 0); } };
  fit(); requestAnimationFrame(fit); document.fonts?.ready.then(fit);
  return { get value() { return t.value; }, set value(v) { t.value = v; t.dispatchEvent(new Event('input')); }, focus: () => t.focus(), line(n) { const L = t.value.split('\n'); let a = 0; for (let i = 0; i < n - 1; i++) a += L[i].length + 1; t.focus(); t.setSelectionRange(a, a + (L[n - 1] || '').length); } };
}
// Easy words for the errors that beginners see most.
const HELP = [['SyntaxError', 'Python cannot read this line. Look for a missing colon, bracket or quote, here or one line above.'], ['IndentationError', 'The spaces at the start of the line do not fit. Lines in the same block need the same number of spaces.'], ['TabError', 'Tabs and spaces are mixed. Use 4 spaces.'], ['NameError', 'Python does not know this name. Is it spelled the same everywhere? Did you give it a value first?'], ['IndexError', 'You asked for a place that does not exist. A list with n things has the places 0 to n - 1.'], ['KeyError', 'This key is not in the dictionary. Check with "in" first, or use .get().'], ['TypeError', 'You used a value of the wrong type. Print type(x) to see what it is. Did a function forget its return?'], ['AttributeError', 'This value does not have that. Often it is None: maybe a node is missing.'], ['ValueError', 'The type is right, but the value does not fit.'], ['ZeroDivisionError', 'You divided by 0.'], ['RecursionError', 'The function calls itself forever. Check the base case.'], ['ModuleNotFoundError', 'This module is not in the app. The normal Python modules work.']];
export const explain = m => (HELP.find(([k]) => m.startsWith(k)) || [])[1] || '';
export const errorHtml = r => `<span class="e">${r.line ? `Line ${r.line}: ` : ''}${esc(r.error)}</span>${explain(r.error) ? `\n${esc(explain(r.error))}` : ''}`;
// Runs something, keeps the button honest and offers Stop.
export async function busy(btn, out, job) {
  if (btn.dataset.on) { Py.stop(); return null; }
  const name = btn.textContent; btn.dataset.on = 1; btn.textContent = 'Stop'; const slow = setTimeout(() => { out.innerHTML = '<div class="term">Starting Python. The first time takes a few seconds…</div>'; }, 350);
  try { return await job(); } catch (e) { toast(e.message); out.innerHTML = `<div class="term"><span class="e">${esc(e.message)}</span></div>`; return null; } finally { clearTimeout(slow); delete btn.dataset.on; btn.textContent = name; }
}
export async function runFree(btn, out, code) {
  const r = await busy(btn, out, () => Py.run(code)); if (!r) return;
  out.innerHTML = `<div class="term" role="status">${esc(r.out || '')}${r.error ? (r.out && !r.out.endsWith('\n') ? '\n' : '') + errorHtml(r) : r.out ? '' : '<span style="opacity:.75">It worked, but nothing was printed. Use print(...) to see a value.</span>'}</div>`;
}
// "Run" on the examples of a lesson: the example becomes an editor.
export function runnable(root) {
  // Wide pictures may shrink a little on a phone. After that you can push them sideways, so the text in them stays readable.
  root.querySelectorAll('.les .pic').forEach(p => { const w = +p.getAttribute('width'); p.style.minWidth = Math.round(w * (w > 420 ? 0.74 : 0.86)) + 'px'; });
  root.querySelectorAll('.les .fig').forEach(f => { if (f.scrollWidth > f.clientWidth + 6) { f.tabIndex = 0; f.insertAdjacentHTML('afterend', '<p class="swipe">↔ Push the picture sideways to see all of it.</p>'); } });
  root.querySelectorAll('[data-run]').forEach(b => {
    const h = document.createElement('div'); h.className = 'cbh'; h.innerHTML = '<span>Python</span><button class="btn alt sm run" aria-label="Run this example">Run</button>'; b.prepend(h); const btn = h.lastChild;
    btn.onclick = () => {
      const code = b.querySelector('.code').textContent.replace(/^\n+|\s+$/g, ''), w = document.createElement('div');
      w.innerHTML = '<div class="edx"></div><div class="row"><button class="btn sm go">Run</button><button class="btn alt sm no">Close</button><span class="g">Change something and run it again.</span></div><div class="outx"></div>';
      b.hidden = true; b.after(w); const ed = editor(w.querySelector('.edx'), { code: code + '\n' }), go = w.querySelector('.go'), out = w.querySelector('.outx');
      go.onclick = () => runFree(go, out, ed.value); w.querySelector('.no').onclick = () => { w.remove(); b.hidden = false; btn.focus(); }; go.click();
    };
  });
}
