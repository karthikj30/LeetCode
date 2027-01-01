// Small helpers that every screen uses.
import { esc } from './draw.js';
export { esc };
const cache = new Map();
// Which screen is open. newScreen() starts one; here() gives a question: is this screen still open?
let turn = 0;
export const here = () => { const me = turn; return () => me === turn; };
export const newScreen = () => { turn++; return here(); };
const never = new Promise(() => {});
// A screen that was left while its data was loading never gets it, so it cannot draw itself over the new one.
export function get(path, text) {
  const still = here();
  if (!cache.has(path)) cache.set(path, fetch(path).then(r => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return text ? r.text() : r.json(); }).catch(e => { cache.delete(path); throw e; }));
  return cache.get(path).then(v => (still() ? v : never), e => { if (still()) throw e; return never; });
}
export const data = n => get(`data/${n}.json`);
export const lv = d => (d ? `<span class="lv ${d[0]}">${d}</span>` : '');
export const ext = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}<span class="vh"> (opens a new page)</span></a>`;
export const back = (u, t) => `<a class="back" href="${u}">‹ ${t}</a>`;
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// How long ago, in easy words.
export const ago = t => { const m = Math.max(0, (Date.now() - new Date(t)) / 60000); return m < 1 ? 'just now' : m < 60 ? `${Math.floor(m)} min ago` : m < 1440 ? count(Math.floor(m / 60), 'hour') + ' ago' : m < 10080 ? count(Math.floor(m / 1440), 'day') + ' ago' : new Date(t).toLocaleDateString(); };
let tt; export function toast(m) { document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.append(d); clearTimeout(tt); tt = setTimeout(() => d.remove(), 3200); }
export const videoRow = v => `<li><div class="it"><span class="tx">${ext(v.u, `<b>${esc(v.t)}</b>`)}<small>${esc(v.ch)} · ${v.l}${v.d ? ' · ' + v.d : ''}${v.w ? `<br>Watch: ${esc(v.w)}` : ''}</small></span><button class="btn alt sm wt" data-wt="${esc(v.u)}" data-n="${esc(v.t)}">Watch together</button><span class="tag">${v.main ? 'Start here' : v.l === 'Hindi' ? 'In Hindi' : 'Backup'}</span></div></li>`;
