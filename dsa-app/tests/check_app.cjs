// Opens the app in Chromium and checks it.  Usage: node tests/check_app.cjs <part> [address]
// Parts: crawl-mobile crawl-desktop crawl-big anim quest quest-big solve press code offline use. A part can be split: crawl-mobile:1/3
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.dirname(__dirname), [, , arg, URL0 = 'http://localhost:8123/'] = process.argv, [part, shard = '1/1'] = arg.split(':'), [I, N] = shard.split('/').map(Number), mine = L => L.filter((_, i) => i % N === I - 1), D = n => JSON.parse(fs.readFileSync(`${R}/public/data/${n}.json`, 'utf8'));
const bad = []; let ok = 0; const is = (c, m) => { c ? ok++ : bad.push(m); };
const T = D('topics').topics, Q = D('questions'), SOL = fs.readdirSync(`${R}/public/data/q`).flatMap(f => Object.values(JSON.parse(fs.readFileSync(`${R}/public/data/q/${f}`, 'utf8')))), M45 = D('plan').days.flatMap(d => d.s.map(x => x[0])), PAGES = [0, 95, 30, 144, 214];
(async () => {
  const b = await chromium.launch(), size = { 'crawl-desktop': [1280, 860], 'crawl-big': [390, 844], solve: [1280, 860], 'quest-big': [1280, 860] }[part] || [390, 844];
  const c = await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: size[0] < 500, isMobile: size[0] < 500, reducedMotion: part.startsWith('quest') || part === 'anim' ? 'reduce' : 'no-preference', serviceWorkers: part === 'offline' ? 'allow' : 'block', acceptDownloads: true });
  const p = await c.newPage(); let where = '';
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/registration blocked by Playwright/.test(m.text())) bad.push(`${where} console: ${m.text().slice(0, 200)}`); });
  p.on('pageerror', e => bad.push(`${where} error: ${e.message}`)); p.on('response', r => r.status() >= 400 && bad.push(`${where} HTTP ${r.status()} ${r.url()}`));
  p.on('dialog', d => d.accept());
  const go = async h => { where = h; await p.evaluate(() => delete document.documentElement.dataset.at).catch(() => {}); if (p.url() === URL0 + '#/' + h) await p.reload(); else await p.goto(URL0 + '#/' + h); await p.waitForFunction(h => document.documentElement.dataset.at === h, '#/' + h); };
  const { VIZ } = await import('file://' + R + '/public/js/viz/all.js');
  if (part.startsWith('crawl')) {
    if (part === 'crawl-big') { await go(''); await p.evaluate(() => localStorage.setItem('dsa-step-by-step', JSON.stringify({ v: 1, size: 3, theme: 'dark', days: {} }))); await p.reload(); }
    const L = ['', 'plan', 'learn', 'learn/python', 'five', 'watch', 'practice', 'questions', 'cards', 'cards/due', 'quiz', 'quiz/mix', 'tests', 'code', 'books', 'words', 'search', 'search/tree', 'settings', 'python/cheat'];
    for (let i = 1; i <= 30; i++) L.push('day/' + i); for (let i = 1; i <= 21; i++) L.push('python/' + i); for (let i = 1; i <= 4; i++) L.push('tests/' + i);
    T.forEach(t => ['', '/watch', '/read', '/remember', '/quiz', '/practice'].forEach(x => L.push('topic/' + t.id + x))); VIZ.forEach(v => L.push('watch/' + v.id)); SOL.forEach(s => L.push('q/' + s.n)); SOL.forEach(s => M45.includes(s.n) || part === 'crawl-mobile' ? L.push('solve/' + s.n) : 0); L.push('notes', 'together');
    T.filter(t => t.cards).forEach(t => L.push('cards/' + t.id)); T.forEach(t => L.push('quiz/' + t.id));
    const links = new Map(), anchors = new Set([...L.map(x => '#/' + x), ...SOL.map(s => '#/solve/' + s.n)]);
    for (const h of mine(L)) {
      await go(h); const r = await p.evaluate(() => { const vis = e => e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }); return { over: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('main h1').length, links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')), und: /undefined|NaN|\[object/.test(document.querySelector('main').innerText.replace(/undefined behaviou?r/g, '')), noname: [...document.querySelectorAll('main button, main a, main input, main select, main textarea')].filter(e => vis(e) && !e.closest('[aria-hidden=true]') && !(e.innerText || '').trim() && !e.getAttribute('aria-label') && !e.labels?.length && !e.getAttribute('title')).map(e => e.outerHTML.slice(0, 90)), small: innerWidth < 500 ? [...document.querySelectorAll('main button, main .btn, .nav a, .seg a')].filter(e => vis(e) && e.getBoundingClientRect().height < (e.matches('.chk') ? 30 : 33)).map(e => e.outerHTML.slice(0, 90)) : [] }; });
      is(r.over <= 0, `${h}: page is ${r.over}px too wide`); is(r.h1 === 1, `${h}: ${r.h1} main headings`); is(!r.und, `${h}: undefined/NaN in the text`); is(!r.noname.length, `${h}: no name: ${r.noname[0]}`); is(!r.small.length, `${h}: button too small: ${r.small[0]}`); r.links.forEach(x => links.has(x) || links.set(x, h));
    }
    for (const [x, h] of links) { if (x === '#main') continue; if (x.startsWith('#/')) { const m = x.match(/^#\/book\/(\d)\/(\d+)$/); is(m ? +m[2] >= 1 && +m[2] <= PAGES[m[1]] : anchors.has(x) || anchors.has(x.replace(/\/$/, '')), `${h}: dead link ${x}`); } else if (!/^https?:/.test(x)) is(fs.existsSync(R + '/public/' + x), `${h}: no file ${x}`); else is(x.startsWith('https://') || /cs\.usfca|visualgo/.test(x), `${h}: ${x}`); }
    fs.writeFileSync(process.env.LINKS || '/dev/null', JSON.stringify([...links].filter(([x]) => /^https?:/.test(x)))); console.log(L.length, 'screens,', links.size, 'different links');
  }
  if (part === 'anim') {
    let steps = 0;
    for (const v of mine(VIZ)) {
      await go('watch/' + v.id);
      for (let k = 0; k < 4; k++) {
        if (k) { await p.evaluate(() => { document.querySelector('.own').open = true; document.querySelector('.own .rnd').click(); }); }
        const r = await p.evaluate(async () => {
          const o = [], q = s => document.querySelector(s), st = q('.stage'); let n = 0, h0 = st.offsetTop + st.offsetHeight, y0 = scrollY, ys = 0;
          for (;;) {
            n++; const w = st.getBoundingClientRect();
            for (const s of st.querySelectorAll('svg')) { const z = s.getBoundingClientRect(); if (z.right > w.right + 1 || z.left < w.left - 1) o.push('picture wider than the stage'); if (z.width / s.viewBox.baseVal.width < 0.6) o.push('picture very small ' + (z.width / s.viewBox.baseVal.width).toFixed(2)); for (const t of s.querySelectorAll('text')) { const a = t.getBoundingClientRect(); if (a.width && (a.right > z.right + 2 || a.left < z.left - 2 || a.bottom > z.bottom + 2 || a.top < z.top - 2)) o.push('text outside: ' + t.textContent); } }
            const h = st.offsetTop + st.offsetHeight; if (Math.abs(scrollY - y0) > 2) { ys++; y0 = scrollY; } if (Math.abs(h - h0) > 30) { o.push(`buttons jump ${Math.round(h - h0)}px`); h0 = h; }
            if (!q('.say p').textContent) o.push('no sentence'); if (q('.nx').disabled) break; q('.nx').click();
          }
          if (ys > 2) o.push(`the page scrolls ${ys} times`); return { n, o: [...new Set(o)], size: q('.say .n').textContent, args: [...document.querySelectorAll('.own input')].map(i => i.value).join(' | ') };
        });
        steps += r.n; is(!r.o.length, `${v.id} (${r.args}): ${r.o.slice(0, 3).join('; ')}`); is(r.size === `Step ${r.n} of ${r.n}`, `${v.id}: ${r.size} but ${r.n}`);
      }
    } console.log(steps, 'steps drawn');
  }
  // Every LeetCode question: step through its animation, then let Python make new steps for another example.
  if (part.startsWith('quest')) {
    let steps = 0, fresh = 0; const walk = () => p.evaluate(async () => {
      const o = [], q = s => document.querySelector(s), st = q('.stage'); let n = 0, h0 = st.offsetTop + st.offsetHeight, y0 = scrollY, ys = 0;
      for (;;) {
        n++; const w = st.getBoundingClientRect();
        for (const e of st.querySelectorAll('.wd')) { const z = e.getBoundingClientRect(); if (z.right > w.right + 1 || z.left < w.left - 1) o.push('picture wider than the stage: ' + e.className + ' ' + Math.round(z.width)); }
        for (const s of st.querySelectorAll('svg')) { const z = s.getBoundingClientRect(), k = z.width / s.viewBox.baseVal.width; if (k < 0.55) o.push('picture very small ' + k.toFixed(2)); for (const t of s.querySelectorAll('text')) { const a = t.getBoundingClientRect(); if (a.width && (a.right > z.right + 3 || a.left < z.left - 3 || a.bottom > z.bottom + 3 || a.top < z.top - 3)) o.push('text outside: ' + t.textContent); } }
        const h = st.offsetTop + st.offsetHeight; if (Math.abs(scrollY - y0) > 2) { ys++; y0 = scrollY; } if (Math.abs(h - h0) > 30 && st.offsetHeight < 420) { o.push(`buttons jump ${Math.round(h - h0)}px`); h0 = h; }
        const t = q('.say p').textContent; if (!t) o.push('no sentence'); if (/undefined|NaN|\[object|\$[a-z]\b/.test(st.textContent + t + q('.vars').textContent)) o.push('bad text: ' + (st.textContent + t).match(/.{0,20}(undefined|NaN|\[object|\$[a-z]\b).{0,20}/)?.[0]); if (!q('.cl .on')) o.push('no line marked'); if (q('.nx').disabled) break; q('.nx').click();
      }
      if (ys > 2) o.push(`the page scrolls ${ys} times`); return { n, o: [...new Set(o)], size: q('.say .n').textContent, last: q('.say p').textContent };
    });
    for (const s of mine(SOL)) {
      await go('q/' + s.n); let r = await walk(); steps += r.n; is(!r.o.length, `${s.n}: ${r.o.slice(0, 3).join('; ')}`); is(r.size === `Step ${r.n} of ${r.n}` && r.n === s.steps.length, `${s.n}: ${r.size} but ${r.n}`);
      const say = await p.evaluate(async () => { const q = x => document.querySelector(x); q('.own').open = true; const b = q('.own .rnd'); b.click(); for (let i = 0; i < 400; i++) { await new Promise(f => setTimeout(f, 50)); if (!b.disabled) return q('.own .err').hidden ? '' : q('.own .err').textContent; } return 'no answer after 20 seconds'; });
      is(!say, `${s.n}: another example: ${say}`); if (!say) { r = await walk(); fresh += r.n; is(!r.o.length, `${s.n} (other example): ${r.o.slice(0, 3).join('; ')}`); }
      if (s.ret !== 'class') { const t = await p.evaluate(async () => { const q = x => document.querySelector(x), b = q('.shw'); b.click(); for (let i = 0; i < 400; i++) { await new Promise(f => setTimeout(f, 30)); if (!b.disabled) return q('.own .err').hidden ? '' : q('.own .err').textContent; } return 'no answer'; }); is(!t, `${s.n}: own numbers, the same ones again: ${t}`); }
    } console.log(steps, 'recorded steps and', fresh, 'new steps drawn');
  }
  if (part === 'solve') {
    for (const s of mine(SOL)) {
      await go('solve/' + s.n); await p.locator('.go').click(); await p.waitForSelector('.outx h3, .outx .term .e', { timeout: 60000 }); is(!/All \d+ tests passed/.test(await p.locator('.outx').innerText()), `${s.n}: the empty start passes`);
      await p.locator('textarea').fill(s.sol); await p.evaluate(() => (document.querySelector('.outx').innerHTML = '')); await p.locator('.go').click(); await p.waitForSelector('.outx h3, .outx .term .e', { timeout: 30000 }); const t = await p.locator('.outx').innerText(); is(/All \d+ tests passed/.test(t), `${s.n}: ${t.slice(0, 200)}`);
    } await go('practice'); is((await p.locator('main').innerText()).includes(`${mine(SOL).filter(s => M45.includes(s.n)).length} of 45 solved`), 'solved count');
  }
  // ("Save as a file" downloads a file; the part "use" checks that.) Presses every single button on every kind of screen, each time on a fresh page: something has to happen, and nothing may break.
  if (part === 'press') {
    const P = ['', 'plan', 'day/9', 'learn', 'topic/arrays', 'topic/arrays/watch', 'topic/arrays/read', 'topic/arrays/remember', 'topic/arrays/quiz', 'topic/arrays/practice', 'python/5', 'python/cheat', 'watch', 'watch/binary-search', 'practice', 'questions', 'cards/hashing', 'cards/due', 'quiz/hashing', 'quiz/mix', 'tests/1', 'code', 'books', 'book/1/5', 'q/1', 'q/200', 'solve/1', 'notes', 'words', 'search/tree', 'settings', 'together', 'five']; let n = 0;
    const sel = 'button:not(.thm),summary,select,[role=checkbox],input[type=range],input[type=checkbox]'; await p.addInitScript(() => { window.__o = []; window.open = u => { window.__o.push(u); return null; }; window.print = () => window.__o.push('print'); });
    const ready = async h => { await go(h); await p.waitForFunction(() => document.querySelector('main h1,main .pages,main .fc')); await p.waitForTimeout(h.startsWith('book/') ? 1200 : 60); };
    for (const h of mine(P)) {
      await ready(h); const count = await p.evaluate(s => [...document.querySelectorAll('main ' + s.split(',').join(',main '))].filter(e => e.checkVisibility() && !e.disabled).length, sel);
      const step = count > 60 ? Math.ceil(count / 60) : 1; // long lists repeat the same button
      for (let i = 0; i < count; i += step) {
        if (i) { await p.evaluate(() => localStorage.clear()); await ready(h); } const before = bad.length, r = await p.evaluate(async ([s, i]) => {
          const e = [...document.querySelectorAll('main ' + s.split(',').join(',main '))].filter(e => e.checkVisibility() && !e.disabled)[i]; if (!e) return null; const name = (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 50), snap = () => document.body.innerHTML + location.hash + window.__o.length + document.activeElement?.className + [...document.querySelectorAll('details')].map(d => d.open) + [...document.querySelectorAll('input,select,textarea')].map(x => x.value + x.checked) + (document.querySelector('dialog')?.open || '') + scrollY + JSON.stringify(localStorage) + speechSynthesis?.speaking + speechSynthesis?.pending, a = snap();
          if (e.tagName === 'SELECT') { const o = [...e.options].find(o => !o.selected); if (!o) return { name, ok: true }; e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } else if (e.type === 'range') { e.value = e.max; e.dispatchEvent(new Event('input', { bubbles: true })); } else e.click();
          for (let k = 0; k < 30; k++) { await new Promise(f => setTimeout(f, 50)); if (snap() !== a) break; } await new Promise(f => setTimeout(f, 60)); return { name, ok: snap() !== a, und: /undefined|NaN|\[object/.test(document.querySelector('main').innerText) };
        }, [sel, i]).catch(e => (/navigat|context/i.test(e.message) ? { name: 'opens a page', ok: true } : { name: e.message, ok: false }));
        if (!r) continue; n++; is(r.ok || r.name === 'Save as a file', `${h}: button "${r.name}" does nothing`); is(!r.und, `${h}: after "${r.name}": undefined/NaN in the text`); if (bad.length > before + 2) bad.splice(before + 2);
      }
    }
    await go(''); for (const t of ['dark', 'light', 'dark']) { await p.locator('.thm').click(); const now = await p.evaluate(() => document.documentElement.dataset.theme); n++; is(['dark', 'light'].includes(now), 'theme button'); } console.log(n, 'buttons pressed');
  }
  if (part === 'code') {
    await go('code'); let n = 0; const files = [...fs.readdirSync(R + '/public/data/topics').map(f => 'topics/' + f), ...fs.readdirSync(R + '/public/data/python').map(f => 'python/' + f)];
    const r = await p.evaluate(async files => { const Py = await import('./js/python.js'), o = []; let n = 0; for (const f of files) { const d = document.createElement('div'); d.innerHTML = await (await fetch('data/' + f)).text(); for (const b of d.querySelectorAll('[data-run]')) { const code = b.querySelector('.code').textContent, out = b.querySelector('.out').cloneNode(true); out.querySelectorAll('.ol').forEach(x => x.remove()); const x = await Py.run(code); n++; const a = (x.out || '').trimEnd() + (x.error ? '\n' + x.error : ''), w = out.textContent.trim(); if (a.trim() !== w) o.push([f, a.slice(0, 150), w.slice(0, 150), code.slice(0, 80)]); } } return { n, o }; }, files);
    console.log(r.n, 'examples run in the browser'); r.o.forEach(x => bad.push(JSON.stringify(x))); ok += r.n - r.o.length;
    // A loop that never ends, the Stop button, errors, too much output
    const run = async (code, wait) => { await p.locator('textarea').fill(code); await p.evaluate(() => (document.querySelector('.outx').innerHTML = '')); await p.locator('.go').click(); if (wait) { await p.waitForTimeout(wait); await p.locator('.go').click(); } await p.waitForFunction(() => { const t = document.querySelector('.outx .term'); return t && !/Starting Python/.test(t.textContent); }, null, { timeout: 40000 }); return p.locator('.outx').innerText(); };
    let t = await run('while True:\n    pass'); is(/more than 10 seconds/.test(t), 'endless loop: ' + t); t = await run('print(1 + 1)'); is(t.trim() === '2', 'after the loop: ' + t); t = await run('while True:\n    pass', 1500); is(/Stopped/.test(t), 'stop: ' + t); t = await run('a = [1, 2]\nprint(a[5])'); is(/Line 2: IndexError/.test(t) && /place that does not exist/.test(t), t); t = await run('if True\n  print(1)'); is(/Line 1: SyntaxError/.test(t), t); t = await run('while True:\n    print("x" * 100)'); is(/Too much output/.test(t), t.slice(-200)); t = await run('def f(n):\n    return f(n + 1)\nf(1)'); is(/RecursionError|Maximum call/.test(t), t.slice(-300)); t = await run('print("ok")'); is(t.trim() === 'ok', 'after recursion: ' + t);
  }
  if (part === 'offline') {
    // The offline list may only name files that are in git. One missing file stops offline use on the real site.
    const inGit = new Set(require('child_process').execSync('git ls-files', { cwd: path.join(__dirname, '..') }).toString().split('\n')), extra = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'files.json'))).filter(f => f !== './' && !inGit.has('public/' + f)); is(!extra.length, 'files.json names files that are not in git: ' + extra);
    await go(''); await p.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise(r => setTimeout(r, 100)); }); is(await p.evaluate(() => !!navigator.serviceWorker.controller), 'no service worker');
    await go('settings'); await p.locator('.off').click(); await p.waitForFunction(() => /^Saved/.test(document.querySelector('.offs').textContent), null, { timeout: 90000 }); ok++;
    await c.setOffline(true); await p.reload(); await p.waitForSelector('main h1');
    for (const h of ['', 'day/9', 'topic/tries/read', 'topic/avl-trees/watch', 'python/11', 'quiz/lcs', 'questions', 'watch/scc']) { await go(h); is(!/did not load/.test(await p.locator('main h1').innerText()), 'offline ' + h); }
    await go('solve/1'); await p.locator('textarea').fill(SOL.find(s => s.n === 1).sol); await p.locator('.go').click(); await p.waitForSelector('.outx h3', { timeout: 60000 }); is(/All \d+ tests passed/.test(await p.locator('.outx').innerText()), 'offline python');
    await go('book/4/40'); await p.waitForSelector('.pg canvas', { timeout: 30000 }); ok++;
  }
  if (part === 'use') {
    await go('day/1'); const n = await p.locator('[data-s]').count(); for (let i = 0; i < n; i++) await p.locator('[data-s]').nth(i).click(); is(/undo/.test(await p.locator('.fin').innerText()), 'day not done'); await go(''); is(/Day 2/.test(await p.locator('h1').innerText()), 'home does not show day 2'); is((await p.locator('.dbox.ok').count()) === 1, 'day box');
    await p.reload(); await p.waitForSelector('.dbox'); is((await p.locator('.dbox.ok').count()) === 1, 'progress lost after reload');
    await go('cards/hashing'); for (let i = 0; i < 5; i++) { await p.locator('.fc').click(); await p.locator(i ? '.yes' : '.no').click(); } await p.locator('.fc').click(); await p.locator('.yes').click(); is(/Finished! 5 of 6/.test(await p.locator('main').innerText()), 'cards');
    await go('quiz/hashing'); for (let i = 0; i < 4; i++) { const qs = D('quiz').hashing[i]; const right = await p.evaluate(h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; }, qs[1]); await p.locator('.op', { hasText: right }).first().click(); await p.locator('.nx').click(); } is(/4 of 4 right/.test(await p.locator('main').innerText()), 'quiz: ' + (await p.locator('main').innerText()));
    // revision dates
    await go('solve/217'); await p.locator('textarea').fill(SOL.find(s => s.n === 217).sol); await p.locator('.go').click(); await p.waitForSelector('.outx h3', { timeout: 60000 }); is(/day after tomorrow/.test(await p.locator('.outx').innerText()), 'revision text');
    const back = n => p.evaluate(n => { const k = 'dsa-step-by-step', s = JSON.parse(localStorage.getItem(k)); const d = new Date(); const f = x => { const y = new Date(d); y.setDate(y.getDate() + x); return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; }; s.solved[217].on = f(-n); s.solved[217].due = f(0); localStorage.setItem(k, JSON.stringify(s)); return f(14 - n); }, n);
    const want = await back(2); await p.reload(); await go(''); is(/1 question/.test(await p.locator('main').innerText()), 'due question on home'); await go('solve/217'); await p.locator('.go').click(); await p.waitForSelector('.outx h3', { timeout: 60000 }); let s = await p.evaluate(() => JSON.parse(localStorage.getItem('dsa-step-by-step')).solved[217]); is(s.due === want && s.step === 2, `second revision ${JSON.stringify(s)} want ${want}`);
    await back(14); await p.reload(); await go('solve/217'); await p.locator('.go').click(); await p.waitForSelector('.outx h3', { timeout: 60000 }); s = await p.evaluate(() => JSON.parse(localStorage.getItem('dsa-step-by-step')).solved[217]); is(s.due === null, 'third time ' + JSON.stringify(s));
    // save and load the progress
    await go('settings'); const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('.ex').click()]), f = await dl.path(); await p.locator('.rs').click(); await go(''); is((await p.locator('.dbox.ok').count()) === 0, 'delete'); await go('settings'); await p.locator('.im').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: fs.readFileSync(f) }); await p.waitForTimeout(200); await go(''); is((await p.locator('.dbox.ok').count()) === 1, 'load'); await go('settings'); await p.locator('.im').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('hello') }); is(await p.locator('.toast', { hasText: 'not a progress file' }).waitFor({ timeout: 3000 }).then(() => true, () => false), 'wrong file');
    await p.locator('[data-size="3"]').click(); await p.locator('[data-theme="dark"]').click(); is(await p.evaluate(() => document.documentElement.dataset.size === '3' && document.documentElement.dataset.theme === 'dark'), 'look'); await p.locator('[data-size="1"]').click(); await p.locator('[data-theme=""]').click();
    // a slow screen that was left must not draw itself over the new one
    for (const [slow, file] of [['questions', 'questions.json'], ['topic/hashing/read', 'topics/hashing.html'], ['solve/217', 'q/05_hash_prefix.json'], ['python/3', 'python/3.html'], ['words', 'glossary.json'], ['tests', 'selftests.json']]) {
      await p.route('**/data/' + file, async r => { await new Promise(f => setTimeout(f, 500)); await r.continue(); });
      await p.goto('about:blank'); await go('settings'); await p.evaluate(h => { location.hash = '#/' + h; }, slow); await p.waitForTimeout(150); await p.evaluate(() => { location.hash = '#/settings'; }); await p.waitForTimeout(900);
      is(/Settings/.test(await p.locator('main h1').innerText()), `left ${slow} while it was loading, but it came back: ` + (await p.locator('main h1').innerText())); await p.unroute('**/data/' + file);
    }
    // own numbers, wrong input, keyboard, play
    await go('watch/bubble-sort'); await p.locator('.own summary').click(); await p.locator('.own input').fill('3, x'); await p.locator('.own form .btn').first().click(); is(/not a whole number/.test(await p.locator('.err').innerText()), 'own numbers error'); await p.locator('.own input').fill('3 1 2'); await p.locator('.own form .btn').first().click(); is(/3/.test(await p.locator('.stage').innerText()), 'own numbers'); await p.locator('select').selectOption('800'); await p.locator('.play').click(); await p.waitForTimeout(2600); is(!/^Step [12] /.test(await p.locator('.say .n').innerText()), 'play ' + (await p.locator('.say .n').innerText())); await p.locator('.play').click();
    // book: pages, links, search, back
    await go('book/4/107'); await p.waitForSelector('.pg[data-p="107"] canvas', { timeout: 30000 }); await p.locator('.pn').fill('5'); await p.locator('.pn').press('Enter'); await p.waitForSelector('.pg[data-p="5"] canvas', { timeout: 30000 }); await p.waitForTimeout(600); is((await p.evaluate(() => location.hash)) === '#/book/4/5', 'book hash ' + (await p.evaluate(() => location.hash))); await p.locator('.zi').click(); await p.waitForTimeout(500); is(await p.evaluate(() => document.querySelector('.pg').offsetWidth > document.querySelector('.pages').clientWidth), 'zoom'); is((await p.locator('.pn').inputValue()) === '5', 'page after zoom');
    await go('search'); await p.locator('main input').fill('heap'); is(/Heaps/.test(await p.locator('.r').innerText()), 'search'); await go('questions'); await p.locator('main input').fill('two sum'); is(/1\. Two Sum/.test(await p.locator('.list').innerText()), 'question search');
    await go('learn'); await p.evaluate(() => scrollTo(0, 1500)); await p.locator('a[href="#/topic/bst"]').first().click(); await p.waitForFunction(() => document.querySelector('h1').textContent === 'BST'); is((await p.evaluate(() => scrollY)) === 0, 'new page starts at the top'); await p.goBack(); await p.waitForFunction(() => document.querySelector('h1').textContent === 'Learn'); await p.waitForTimeout(100); is((await p.evaluate(() => scrollY)) > 900, 'back keeps the place');
    await go('python/8'); await p.locator('.run').first().click(); await p.waitForSelector('.outx .term', { timeout: 40000 }); await p.waitForFunction(() => /40 20 4/.test(document.querySelector('.outx').innerText), null, { timeout: 40000 }); ok++;
  }
  console.log(part, '-', ok, 'checks fine,', bad.length, 'problems'); [...new Set(bad)].slice(0, 40).forEach(x => console.log(' -', x)); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(part, 'STOPPED', e.message.slice(0, 600)); bad.forEach(x => console.log(' -', x)); process.exit(2); });
