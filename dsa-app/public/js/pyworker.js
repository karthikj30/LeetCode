// Python (Pyodide) runs here, away from the page, so a loop that never stops can be ended.
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';
const ready = (async () => {
  const base = new URL('../vendor/pyodide/', import.meta.url).href;
  const py = await loadPyodide({ indexURL: base });
  for (const f of ['./harness.py', './trace.py']) py.runPython(await (await fetch(new URL(f, import.meta.url))).text());
  postMessage({ ready: true });
  return py;
})();
ready.catch(e => postMessage({ failed: String(e && e.message || e) }));
onmessage = async e => {
  const { id, code, spec, trace } = e.data, py = await ready;
  const f = py.globals.get(trace ? 'trace_json' : spec ? 'run_tests' : 'run_free');
  let r; try { r = JSON.parse(trace ? f(...trace) : spec ? f(code, spec) : f(code)); } catch (x) { r = { error: String(x.message || x).split('\n').filter(Boolean).at(-1), line: null, out: '' }; }
  f.destroy(); postMessage({ id, r });
};
