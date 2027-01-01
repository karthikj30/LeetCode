// Talks to the Python worker. Stops it when a program needs more than 10 seconds.
let w = null, up = null, n = 0; const wait = new Map();
export function start() {
  if (up) return up;
  up = new Promise((res, rej) => {
    w = new Worker(new URL('./pyworker.js', import.meta.url), { type: 'module' });
    const fail = m => { up = null; w && w.terminate(); w = null; rej(new Error(m)); };
    w.onmessage = e => { if (e.data.ready) res(); else if (e.data.failed) fail('Python could not start: ' + e.data.failed); else { const f = wait.get(e.data.id); wait.delete(e.data.id); f && f(e.data.r); } };
    w.onerror = () => fail('Python could not start. Are you online? The first time, it has to be loaded.');
  });
  return up;
}
export function stop() { if (w) w.terminate(); w = null; up = null; for (const f of wait.values()) f({ error: 'Stopped.', line: null, out: '' }); wait.clear(); }
export const run = (code, spec) => send({ code, spec: spec ? JSON.stringify(spec) : null });
// Runs a solution slowly and writes down every step (trace.py).
export const trace = args => send({ trace: args });
async function send(job, limit = 10000) {
  await start();
  return new Promise(res => {
    const id = ++n, t = setTimeout(() => { wait.delete(id); stop(); res({ error: 'Your program ran for more than 10 seconds, so I stopped it. Is there a loop that never ends?', line: null, out: '' }); }, limit);
    wait.set(id, r => { clearTimeout(t); res(r); }); w.postMessage({ id, ...job });
  });
}
