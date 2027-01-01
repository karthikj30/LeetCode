// After month 1: greedy, intervals, search on the answer, more graphs, tries, 2-D DP, bits, special trees.
import { V, A, B, D, S, G, T, Tr, range, mk, ints, int, word, plural } from './base.js';
import { adj, layers, circle, edges } from './w3.js';
const GR = (nodes, E, o) => ({ t: 'graph', nodes, edges: E, ...o });
const bin = (v, w) => v.toString(2).padStart(w, '0').split('').map(Number);

V('one-number', 'bit-manipulation', 'Find the number without a partner', {
  idea: 'XOR (^) lets equal numbers cancel each other out. What is left has no partner.',
  code: `
def single(a):             ## Every number comes twice, only one comes once
    x = 0                  ## Start with 0
    for n in a:            ## Take every number
        x = x ^ n          ## XOR: a bit flips where n has a 1
    return x               ## All pairs are gone`,
  input: [ints('a', 'Numbers', [5, 3, 5, 6, 3], { n: [1, 9], max: 31, rndpairs: 1 })],
  run([a], f) {
    let x = 0; const w = Math.max(3, Math.max(...a).toString(2).length), names = range(0, w).map(i => 2 ** (w - 1 - i)); const W = (i, n, o) => [A('a', a, { st: mk({ cur: i, out: range(0, i ?? a.length) }), size: 44 }), G('in bits', [...(n === undefined ? [] : [bin(o, w), bin(n, w)]), bin(x, w)], { rowh: n === undefined ? ['x'] : ['old x', 'n', 'new x'], colh: names, size: 36, st: n === undefined ? {} : mk({ hit: range(0, w).filter(b => bin(n, w)[b]).map(b => `2,${b}`) }) })];
    f(2, 'x is 0: all bits are off.', W(), { x }); a.forEach((n, i) => { const o = x; x ^= n; f(4, `${o} ^ ${n} = ${x}. Where n has a 1, the bit flips.`, W(i, n, o), { x, n }); }); f(5, `All pairs cancelled out. ${x} is left.`, W(), { x }); return x;
  },
});
V('count-bits', 'bit-manipulation', 'How many bits are 1?', {
  idea: 'n & (n − 1) switches the last 1 off. Count how often you can do that.',
  code: `
def count_ones(n):         ## How many 1s does n have in binary?
    count = 0              ## Nothing counted yet
    while n:               ## As long as a 1 is left
        n = n & (n - 1)    ## Switch the last 1 off
        count += 1         ## Count it
    return count           ## That many 1s`,
  input: [int('n', 'Number', 44, 0, 255)],
  run([n], f) {
    let count = 0; const w = Math.max(4, n.toString(2).length), names = range(0, w).map(i => 2 ** (w - 1 - i)); const W = (rows, h, st) => [G('', rows, { rowh: h, colh: names, size: 38, st })];
    f(2, `${n} in binary.`, W([bin(n, w)], ['n'], {}), { n, count }); while (n) { const m = n & (n - 1), p = w - 1 - Math.log2(n & -n); f(4, `${n} & ${n - 1} = ${m}. The last 1 is off.`, W([bin(n, w), bin(n - 1, w), bin(m, w)], ['old n', 'n − 1', 'new n'], { [`0,${p}`]: 'cur', [`2,${p}`]: 'hit' }), { n: m, count }); n = m; count++; f(5, `That is number ${count}.`, W([bin(n, w)], ['n'], {}), { n, count }); } f(6, `The number has ${plural(count, 'one')}.`, W([bin(n, w)], ['n'], {}), { n, count }); return count;
  },
});

V('merge-spans', 'intervals', 'Join times that overlap', {
  idea: 'Sort by start. Does the next one start before the last one ends? Then join them.',
  code: `
def merge(spans):                                  ## Each span is [start, end]
    spans.sort()                                   ## Sort by start
    out = [spans[0]]                               ## The first one is the first answer
    for start, end in spans[1:]:                   ## Take the others in order
        if start <= out[-1][1]:                    ## Does it start before the last one ends?
            out[-1][1] = max(out[-1][1], end)      ## Then they join: take the later end
        else:                                      ## There is a gap
            out.append([start, end])               ## A new span begins
    return out                                     ## The joined spans`,
  input: [{ k: 'spans', label: 'Times, like 1-3', type: 'spans', def: [[8, 10], [1, 3], [2, 6], [15, 18]] }],
  run([sp], f) {
    sp = sp.map(s => [...s]); const lo = Math.min(...sp.flat()), hi = Math.max(...sp.flat()); const SP = (label, v, st) => ({ t: 'spans', label, v: v.map(z => [...z]), st, lo, hi }); const W = (i, x = {}) => [SP('spans', sp, mk({ cur: i ?? null, out: range(0, i ?? 0) })), ...(out.length ? [SP('out', out, mk(x))] : [])]; const out = [];
    f(0, 'These are the times.', W(), {}); sp.sort((a, b) => a[0] - b[0] || a[1] - b[1]); f(2, 'Sort them by their start.', W(), {}); out.push([...sp[0]]); f(3, `The first one is ${sp[0].join('–')}.`, W(0, { hit: 0 }), {});
    for (let i = 1; i < sp.length; i++) { const [start, end] = sp[i], L = out.at(-1); if (start <= L[1]) { f(5, `${start} is not after ${L[1]}. They overlap.`, W(i, { cmp: out.length - 1 }), { start, end }); L[1] = Math.max(L[1], end); f(6, `Join them: ${L.join('–')}.`, W(i, { hit: out.length - 1 }), { start, end }); } else { out.push([start, end]); f(8, `${start} is after ${L[1]}. There is a gap, so a new span begins.`, W(i, { hit: out.length - 1 }), { start, end }); } }
    f(9, `${plural(sp.length, 'span')} became ${out.length}.`, W(sp.length, { done: range(0, out.length) }), {}); return out;
  },
});

V('jump', 'greedy', 'Can you jump to the end?', {
  idea: 'Remember only one thing: the farthest place you can reach so far.',
  code: `
def can_jump(a):                   ## a[i] is the longest jump from place i
    far = 0                        ## The farthest place we can reach
    for i, x in enumerate(a):      ## Walk through the places
        if i > far:                ## Can we not even get here?
            return False           ## Then the end is too far
        far = max(far, i + x)      ## From here we can reach i + x
    return True                    ## We could get to every place`,
  input: [ints('a', 'Longest jump from each place', [2, 3, 1, 0, 4], { n: [1, 9], max: 9 })],
  run([a], f) {
    let far = 0; const n = a.length; const W = (i, s = 'cur') => [A('a', a, { win: [0, Math.min(far, n - 1)], ptr: { ...(i === undefined ? {} : { i }), far: Math.min(far, n - 1) }, st: mk({ [s]: i ?? null }) })];
    f(2, 'We stand at place 0.', W(), { far }); for (let i = 0; i < n; i++) { const x = a[i]; if (i > far) { f(5, `Place ${i} is farther than ${far}. We cannot get there.`, W(i, 'bad'), { far, i, x }); return false; } const o = far; far = Math.max(far, i + x); f(6, `From place ${i} we can jump up to ${i + x}. ${far > o ? `Now we reach place ${far}.` : `We still reach place ${far}.`}`, W(i), { far, i, x }); } f(7, 'We can reach the end!', W(n - 1, 'hit'), { far }); return true;
  },
});

V('slowest-speed', 'binary-search-on-the-answer', 'Search the answer: how slowly can you eat?', {
  idea: 'Guess a speed. Is it fast enough? Then try slower. Too slow? Try faster. Each guess throws half of the speeds away.',
  code: `
def slowest_speed(piles, hours):                       ## Eat all piles in time, as slowly as possible
    lo, hi = 1, max(piles)                             ## The speed is between 1 and the biggest pile
    while lo < hi:                                     ## Until one speed is left
        mid = (lo + hi) // 2                           ## Guess the middle speed
        need = sum((p + mid - 1) // mid for p in piles)   ## Hours for all piles, each rounded up
        if need <= hours:                              ## Fast enough?
            hi = mid                                   ## Then mid or a slower speed is the answer
        else:                                          ## Too slow?
            lo = mid + 1                               ## Then we must be faster
    return lo                                          ## The slowest speed that works`,
  input: [ints('piles', 'Bananas in each pile', [3, 6, 7, 11], { n: [1, 6], min: 1, max: 30 }), int('hours', 'Hours', 8, 1, 60)],
  check: ([p, h]) => (h < p.length ? `You eat one pile at a time, so you need at least ${p.length} hours.` : ''),
  run([piles, hours], f) {
    let lo = 1, hi = Math.max(...piles); const M = hi; const W = (mid, x) => { const v = range(1, M + 1), show = v.length <= 14; return [B('piles', piles, { h: 90 }), show ? A('possible speeds', v, { noidx: 1, ptr: { lo: lo - 1, hi: hi - 1, ...(mid ? { mid: mid - 1 } : {}) }, st: mk({ [x || 'cur']: mid ? mid - 1 : null, out: [...range(0, lo - 1), ...range(hi, M)] }) }) : T(`speed: from <b>${lo}</b> to <b>${hi}</b>${mid ? `, guess <b>${mid}</b>` : ''}`)]; };
    f(2, `The speed is between 1 and ${hi}.`, W(), { lo, hi, hours });
    while (lo < hi) { const mid = (lo + hi) >> 1, need = piles.reduce((s, p) => s + Math.ceil(p / mid), 0); f(5, `Guess speed ${mid}. Hours: ${piles.map(p => Math.ceil(p / mid)).join(' + ')} = ${need}.`, W(mid), { lo, hi, mid, need }); if (need <= hours) { hi = mid; f(7, `${need} is not more than ${hours}. Fast enough! Try slower.`, W(mid, 'hit'), { lo, hi, mid, need }); } else { lo = mid + 1; f(9, `${need} is more than ${hours}. Too slow! Be faster.`, W(mid, 'bad'), { lo, hi, mid, need }); } }
    f(10, `Only one speed is left: ${lo}.`, W(lo, 'hit'), { lo, hi }); return lo;
  },
});

V('course-order', 'topological-sort', 'In which order can you take the courses?', {
  idea: 'Take what needs nothing first. After that, some other things need nothing any more.', py: 'dgraph',
  code: `
def course_order(graph):                           ## graph[v] = the courses that need v first
    need = {v: 0 for v in graph}                   ## How many courses must come before v?
    for v in graph:                                ## For every course
        for w in graph[v]:                         ## and every course w that needs it
            need[w] += 1                           ## w waits for one more
    line = deque(v for v in graph if need[v] == 0) ## These can start now
    out = []                                       ## The order
    while line:                                    ## As long as something can start
        v = line.popleft()                         ## Take the next one
        out.append(v)                              ## Finish it
        for w in graph[v]:                         ## Who was waiting for it?
            need[w] -= 1                           ## One less to wait for
            if need[w] == 0:                       ## Nothing left to wait for?
                line.append(w)                     ## Then it can start
    return out if len(out) == len(graph) else []   ## If some are missing, there is a circle`,
  input: [edges('E', 'Arrows (0-1 means: 0 before 1)', [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], { dir: 1 })],
  run([E], f) {
    const g = adj(E, 1), n = Object.keys(g).length, need = {}; range(0, n).forEach(v => (need[v] = 0)); const N = circle(n); const line = [], out = []; const W = (c, h) => [GR(N, E, { label: 'small numbers: arrows that still come in', dir: 1, h: 240, st: mk({ hit: h ?? null, cur: c ?? null, done: out, cmp: line }), badge: { ...need } }), D('line', line), D('out', out, { empty: 'nothing yet' })];
    f(2, 'The small numbers show how many courses must come first.', W(), { need: { ...need } }); E.forEach(([, b]) => need[b]++); range(0, n).forEach(v => { if (!need[v]) line.push(v); }); f(6, line.length ? `These need nothing: ${line.join(', ')}. They can start.` : 'Every course waits for another one.', W(), { need: { ...need } });
    while (line.length) { const v = line.shift(); out.push(v); f(10, `Take course ${v}.`, W(v), { v, out: [...out] }); for (const w of g[v]) { need[w]--; if (!need[w]) { line.push(w); f(14, `${w} waits for nothing now. It can start.`, W(v, w), { v, w, need: { ...need } }); } else f(12, `${w} waits for ${plural(need[w], 'course')} now.`, W(v), { v, w, need: { ...need } }); } }
    const ok = out.length === n; f(15, ok ? `A good order is ${out.join(', ')}.` : 'Some courses wait for each other in a circle. There is no order.', W(), { out: [...out] }); return ok ? out : [];
  },
});

const forest = parent => { const kids = {}; parent.forEach((p, i) => { if (p !== i) (kids[p] ??= []).push(i); }); const nodes = []; let x = 0; const go = (k, y, p) => { const c = kids[k] || []; const at = x; if (!c.length) { nodes.push({ k, v: k, x: x++, y, p }); return at; } const xs = c.map(z => go(z, y + 1, k)); const m = (xs[0] + xs.at(-1)) / 2; nodes.push({ k, v: k, x: m, y, p }); return m; }; parent.forEach((p, i) => { if (p === i) go(i, 0, undefined); }); return nodes; };
const pairs = (k, label, def, o) => edges(k, label, def, o);
V('union-find', 'union-find', 'Who belongs to the same group?', {
  idea: 'Every group has one boss. To join two groups, one boss gets the other boss as his own boss.', py: 'pairs',
  code: `
def groups(n, pairs):                      ## n people, and pairs who are friends
    parent = list(range(n))                ## Everybody is their own boss
    def find(x):                           ## Who is the top boss of x?
        while parent[x] != x:              ## Somebody is above x
            x = parent[x]                  ## Go one step up
        return x                           ## This is the top boss
    count = n                              ## At first everybody is alone
    for a, b in pairs:                     ## Take each pair
        ra, rb = find(a), find(b)          ## Find both top bosses
        if ra != rb:                       ## Different groups?
            parent[ra] = rb                ## Join them
            count -= 1                     ## One group less
    return count                           ## How many groups are left?`,
  input: [pairs('E', 'Friends', [[0, 1], [2, 3], [1, 3], [4, 5], [0, 2]])],
  run([E], f) {
    const n = Math.max(...E.flat()) + 1, parent = range(0, n); let count = n; const find = x => { while (parent[x] !== x) x = parent[x]; return x; }; const W = x => [{ t: 'tree', label: 'groups: the boss is on top', nodes: forest(parent), st: mk(x || {}) }, A('parent', parent, { size: 42, st: mk(x || {}) })];
    f(2, 'At first everybody is their own boss.', W(), { parent: [...parent] }); E.forEach(([a, b]) => { const ra = find(a), rb = find(b); f(9, `${a} and ${b}: their bosses are ${ra} and ${rb}.`, W({ cur: [a, b], cmp: [ra, rb] }), { a, b, ra, rb, count }); if (ra !== rb) { parent[ra] = rb; count--; f(12, `Two groups become one. ${rb} is the boss of ${ra} now.`, W({ hit: [ra, rb] }), { a, b, ra, rb, count, parent: [...parent] }); } else f(10, 'The same boss. They are already in one group.', W({ done: [a, b] }), { a, b, ra, rb, count }); });
    f(13, `There ${count === 1 ? 'is 1 group' : `are ${count} groups`}.`, W(), { count }); return count;
  },
});

const WDEF = [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 5], [2, 3, 8], [3, 4, 3]];
V('dijkstra', 'dijkstra', 'The shortest way from one place', {
  idea: 'Always go on from the place with the smallest known distance. If a road gives a shorter way, write it down.', py: 'wgraph',
  code: `
def dijkstra(graph, start):                        ## The shortest distance to every place
    dist = {v: INF for v in graph}                 ## INF means: no way known yet
    dist[start] = 0                                ## The start is 0 away
    heap = [(0, start)]                            ## The heap gives the nearest place first
    while heap:                                    ## As long as something waits
        d, v = heappop(heap)                       ## Take the nearest place v
        if d > dist[v]:                            ## Is this note old?
            continue                               ## Then skip it
        for w, cost in graph[v]:                   ## Look at every road from v
            if d + cost < dist[w]:                 ## Is the way over v shorter?
                dist[w] = d + cost                 ## Write the new distance down
                heappush(heap, (dist[w], w))       ## Go on from w later
    return dist                                    ## All shortest distances`,
  input: [edges('E', 'Roads with length (0-1:4)', WDEF, { w: 1 }), int('start', 'Start at', 0, 0, 7)],
  check: ([E, s]) => (s > Math.max(...E.flatMap(e => [e[0], e[1]])) ? 'The start must be one of the places.' : ''),
  run([E, start], f) {
    const g = adj(E, 0, 1), n = Object.keys(g).length, N = layers(g, start), dist = {}, done = [], est = {}; range(0, n).forEach(v => (dist[v] = Infinity)); dist[start] = 0; let heap = [[0, start]]; const from = {}; const W = (c, h) => [GR(N, E, { label: 'small numbers: distance from the start', h: 260, st: mk({ hit: h ?? null, cur: c ?? null, done }), badge: { ...dist }, est: { ...est } }), D('heap (distance → place)', heap)];
    f(4, `Start at ${start} with distance 0. All others: no way known yet (∞).`, W(), { start });
    while (heap.length) { heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const [d, v] = heap.shift(); if (d > dist[v]) { f(8, `(${d}, ${v}) is an old note. We know a shorter way to ${v}. Skip it.`, W(), { d, v }); continue; } if (!done.includes(v)) done.push(v); f(6, `The nearest place is ${v}, distance ${d}. This is final.`, W(v), { d, v }); for (const [w, cost] of g[v]) { const nd = d + cost; if (nd < dist[w]) { const o = dist[w]; dist[w] = nd; if (from[w] !== undefined) { delete est[`${from[w]}-${w}`]; delete est[`${w}-${from[w]}`]; } from[w] = v; est[`${v}-${w}`] = est[`${w}-${v}`] = 'hit'; heap.push([nd, w]); f(12, `To ${w} over ${v}: ${d} + ${cost} = ${nd}. ${o === Infinity ? 'The first way!' : `Shorter than ${o}!`}`, W(v, w), { d, v, w, cost }); } else f(10, `To ${w} over ${v}: ${d} + ${cost} = ${nd}. Not shorter than ${dist[w]}.`, W(v), { d, v, w, cost }); } }
    f(13, 'Finished. The numbers above the circles are the shortest distances.', W(), {}); return dist;
  },
});
V('cheapest-roads', 'minimum-spanning-tree', 'Connect everything as cheaply as possible', {
  idea: 'Take the cheapest road first. Skip a road if both ends are already connected.', py: 'mst',
  code: `
def cheapest_roads(n, roads):              ## roads: (cost, a, b)
    parent = list(range(n))                ## Everybody is their own group
    def find(x):                           ## Who is the boss of x?
        while parent[x] != x:              ## Somebody is above x
            x = parent[x]                  ## Go one step up
        return x                           ## The top boss
    total = 0                              ## Money so far
    for cost, a, b in sorted(roads):       ## Cheapest road first
        ra, rb = find(a), find(b)          ## Which groups are a and b in?
        if ra != rb:                       ## Not connected yet?
            parent[ra] = rb                ## Build the road: join the groups
            total += cost                  ## Pay for it
    return total                           ## The cheapest price`,
  input: [edges('E', 'Roads with cost (0-1:4)', [[0, 1, 1], [1, 2, 2], [0, 2, 3], [2, 3, 7], [1, 3, 6], [3, 4, 4]], { w: 1 })],
  run([E], f) {
    const n = Math.max(...E.flatMap(e => [e[0], e[1]])) + 1, parent = range(0, n), N = circle(n), est = {}; let total = 0; const find = x => { while (parent[x] !== x) x = parent[x]; return x; }; const R = E.map(([a, b, c]) => [c, a, b]).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]); const W = (i, x = {}) => [GR(N, E, { h: 250, st: mk(x), est: { ...est } }), D('roads, cheapest first', R.map(([c, a, b]) => [`${a}–${b}`, c]), { st: { [`${R[i]?.[1]}–${R[i]?.[2]}`]: 'cur' } })];
    f(7, 'Sort the roads by cost. Nothing is built yet.', W(), { total }); R.forEach(([cost, a, b], i) => { const ra = find(a), rb = find(b), k = E.some(e => e[0] === a && e[1] === b) ? `${a}-${b}` : `${b}-${a}`; est[k] = 'cur'; f(9, `The next cheapest road: ${a}–${b} for ${cost}.`, W(i, { cur: [a, b] }), { cost, a, b, ra, rb, total }); if (ra !== rb) { parent[ra] = rb; total += cost; est[k] = 'hit'; f(12, `It connects two groups. Build it. Total: ${total}.`, W(i, { hit: [a, b] }), { cost, a, b, total }); } else { est[k] = 'out'; f(10, 'Both ends are already connected. This road would make a circle. Skip it.', W(i, {}), { cost, a, b, ra, rb, total }); } });
    f(13, `The cheapest price is ${total}.`, W(), { total }); return total;
  },
});

const trieTree = (root, lab = '•') => { let x = 0; const N = []; const go = (n, c, y, p, k) => { const ks = Object.keys(n).filter(z => z !== '*'); let at; if (!ks.length) at = x++; else { const xs = ks.map(z => go(n[z], z, y + 1, k, k + z)); at = (xs[0] + xs.at(-1)) / 2; } N.push({ k, v: c, x: at, y, p }); return at; }; go(root, lab, 0, undefined, '/'); return N; };
const words = (k, label, def) => ({ k, label, type: 'words', def });
V('trie-insert', 'tries', 'A trie: words share their beginnings', {
  idea: 'Walk letter by letter. If the letter is already there, use it. If not, make a new box. Mark the end of every word.',
  code: `
def build(words):                      ## Put all words into one trie
    root = {}                          ## The start: a box with nothing inside
    for w in words:                    ## Take each word
        node = root                    ## Go back to the start
        for ch in w:                   ## Take each letter
            if ch not in node:         ## Is there no road for this letter?
                node[ch] = {}          ## Make one
            node = node[ch]            ## Walk down this road
        node["*"] = True               ## A star: a word ends here
    return root                        ## The finished trie`,
  input: [words('words', 'Words', ['car', 'cat', 'dog'])],
  run([ws], f) {
    const root = {}, ends = []; const W = (k, s = 'cur', wi) => [{ t: 'tree', label: 'green = a word ends here', nodes: trieTree(root), st: { ...mk({ done: ends }), ...(k ? { [k]: s } : {}) }, gy: 50 }, D('words', ws, { st: wi === undefined ? {} : { [ws[wi]]: 'cur' } })];
    f(2, 'The trie is empty. Only the start is there.', W('/'), {}); ws.forEach((w, wi) => { let n = root, k = '/'; f(4, `The word "${w}". Go back to the start.`, W(k, 'cur', wi), { w }); for (const ch of w) { const isNew = !(ch in n); if (isNew) n[ch] = {}; n = n[ch]; k += ch; f(isNew ? 8 : 8, isNew ? `There is no "${ch}" yet. Make a new box.` : `"${ch}" is already there. Use it again.`, W(k, isNew ? 'hit' : 'cmp', wi), { w, ch }); } n['*'] = true; ends.push(k); f(9, `The word "${w}" ends here. Mark it.`, W(k, 'done', wi), { w }); }); f(10, 'Words with the same beginning share the same boxes.', W(), {}); return root;
  },
});
V('trie-search', 'tries', 'Look for a word in a trie', {
  idea: 'Follow the letters. If a road is missing, the word is not there. At the end there must be a star.', py: 'trie',
  code: `
def has(root, word):               ## Is this word in the trie?
    node = root                    ## Begin at the start
    for ch in word:                ## Take each letter
        if ch not in node:         ## Is there no road?
            return False           ## Then the word is not here
        node = node[ch]            ## Walk down the road
    return "*" in node             ## Does a word end here?`,
  input: [words('words', 'Words in the trie', ['car', 'card', 'dog']), word('word', 'Look for', 'car', { n: [1, 6] })],
  run([ws, w], f) {
    const root = {}, ends = []; ws.forEach(z => { let n = root, k = '/'; for (const c of z) { n = n[c] ??= {}; k += c; } n['*'] = true; ends.push(k); }); let n = root, k = '/'; const path = []; const W = s => [{ t: 'tree', label: 'green = a word ends here', nodes: trieTree(root), st: { ...mk({ done: ends }), ...mk({ cmp: path }), [k]: s }, gy: 50 }];
    f(2, `Look for "${w}". Begin at the start.`, W('cur'), {}); for (const ch of w) { if (!(ch in n)) { f(5, `There is no road for "${ch}". The word is not here.`, W('bad'), { ch }); return false; } path.push(k); n = n[ch]; k += ch; f(6, `There is a road for "${ch}".`, W('cur'), { ch }); } const ok = '*' in n; f(7, ok ? 'A word ends here. Found!' : 'No word ends here. It is only the beginning of a longer word.', W(ok ? 'hit' : 'bad'), {}); return ok;
  },
});

V('knapsack', 'knapsack', 'What do you put into the bag?', {
  idea: 'Fill a table. For every thing and every bag size: leave it out, or take it and use the best answer for the smaller bag.',
  code: `
def knapsack(weights, values, cap):                    ## Each thing can go in once
    n = len(weights)                                   ## How many things?
    t = [[0] * (cap + 1) for _ in range(n + 1)]        ## A table full of zeros
    for i in range(1, n + 1):                          ## Add thing after thing
        w, v = weights[i - 1], values[i - 1]           ## Its weight and its value
        for c in range(cap + 1):                       ## For every bag size
            t[i][c] = t[i - 1][c]                      ## Leave it out: the answer from above
            if w <= c:                                 ## Does it fit?
                t[i][c] = max(t[i][c], t[i - 1][c - w] + v)   ## Or take it, if that is better
    return t[n][cap]                                   ## The best value for the full bag`,
  input: [ints('weights', 'Weights', [1, 3, 4], { n: [1, 4], min: 1, max: 9 }), ints('values', 'Values', [15, 20, 30], { n: [1, 4], max: 60 }), int('cap', 'Bag size', 5, 1, 8)],
  check: ([w, v]) => (w.length !== v.length ? 'Give the same number of weights and values.' : ''),
  run([ws, vs, cap], f) {
    const n = ws.length, t = range(0, n + 1).map(() => range(0, cap + 1).map(() => 0)), fill = new Set(range(0, cap + 1).map(c => `0,${c}`)); const W = x => [G('columns: bag size', t.map((r, i) => r.map((v, c) => (fill.has(`${i},${c}`) ? v : ''))), { rowh: ['nothing', ...ws.map((w, i) => `${w}kg=${vs[i]}`)], colh: range(0, cap + 1), st: mk(x || {}) })];
    f(3, 'With no things, every bag is worth 0.', W(), { n, cap }); for (let i = 1; i <= n; i++) { const w = ws[i - 1], v = vs[i - 1]; for (let c = 0; c <= cap; c++) { t[i][c] = t[i - 1][c]; fill.add(`${i},${c}`); if (w > c) { f(7, `Bag ${c}: the thing with weight ${w} does not fit. Copy ${t[i][c]} from above.`, W({ hit: `${i},${c}`, cmp: `${i - 1},${c}` }), { i, w, v, c }); continue; } const skip = t[i - 1][c], take = t[i - 1][c - w] + v; t[i][c] = Math.max(skip, take); f(9, `Bag ${c}: leave it out = ${skip}, take it = ${t[i - 1][c - w]} + ${v} = ${take}. Best: ${t[i][c]}.`, W({ hit: `${i},${c}`, cmp: [`${i - 1},${c}`, `${i - 1},${c - w}`] }), { i, w, v, c }); } } f(10, `The best value is ${t[n][cap]}.`, W({ hit: `${n},${cap}` }), {}); return t[n][cap];
  },
});
V('lcs', 'lcs', 'The longest common subsequence', {
  idea: 'Compare two words in a table. Same letters: go diagonal and add 1. Different: take the bigger neighbour.',
  code: `
def lcs(a, b):                                             ## Letters in the same order in both words
    t = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]    ## A table full of zeros
    for i in range(1, len(a) + 1):                         ## Every letter of a
        for j in range(1, len(b) + 1):                     ## with every letter of b
            if a[i - 1] == b[j - 1]:                       ## The same letter?
                t[i][j] = t[i - 1][j - 1] + 1              ## Diagonal neighbour plus 1
            else:                                          ## Different letters
                t[i][j] = max(t[i - 1][j], t[i][j - 1])    ## The bigger one: above or left
    return t[len(a)][len(b)]                               ## The answer is in the corner`,
  input: [word('a', 'First word', 'abcde', { n: [1, 6] }), word('b', 'Second word', 'ace', { n: [1, 6] })],
  run([a, b], f) {
    const t = range(0, a.length + 1).map(() => range(0, b.length + 1).map(() => 0)), fill = new Set(); range(0, a.length + 1).forEach(i => fill.add(`${i},0`)); range(0, b.length + 1).forEach(j => fill.add(`0,${j}`)); const W = x => [G('', t.map((r, i) => r.map((v, j) => (fill.has(`${i},${j}`) ? v : ''))), { rowh: ['–', ...a], colh: ['–', ...b], st: mk(x || {}) })];
    f(2, 'An empty word has nothing in common with any word: 0.', W(), {}); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { fill.add(`${i},${j}`); if (a[i - 1] === b[j - 1]) { t[i][j] = t[i - 1][j - 1] + 1; f(6, `"${a[i - 1]}" and "${b[j - 1]}" are the same. Diagonal ${t[i - 1][j - 1]} + 1 = ${t[i][j]}.`, W({ hit: `${i},${j}`, cmp: `${i - 1},${j - 1}` }), { i, j }); } else { t[i][j] = Math.max(t[i - 1][j], t[i][j - 1]); f(8, `"${a[i - 1]}" and "${b[j - 1]}" are different. The bigger of ${t[i - 1][j]} and ${t[i][j - 1]} is ${t[i][j]}.`, W({ cur: `${i},${j}`, cmp: [`${i - 1},${j}`, `${i},${j - 1}`] }), { i, j }); } } const r = t[a.length][b.length]; f(9, `The longest common subsequence has ${plural(r, 'letter')}.`, W({ hit: `${a.length},${b.length}` }), {}); return r;
  },
});

V('avl', 'avl-trees', 'A search tree that repairs itself', {
  idea: 'After every insert, compare the heights of both sides. Is one side 2 levels deeper? Turn the tree there.', py: 'avl',
  code: `
def insert(n, x):                                      ## Put x into the tree under node n
    if n is None:                                      ## Is this place free?
        return Node(x)                                 ## x lives here
    if x < n.val:                                      ## Smaller: go left
        n.left = insert(n.left, x)                     ## Put it into the left side
    else:                                              ## Bigger: go right
        n.right = insert(n.right, x)                   ## Put it into the right side
    update(n)                                          ## Measure the height of n again
    balance = height(n.left) - height(n.right)         ## Left height minus right height
    if balance > 1:                                    ## Is the left side too deep?
        if x > n.left.val:                             ## Does the left side lean to the right?
            n.left = rotate_left(n.left)               ## First turn the child
        return rotate_right(n)                         ## Then turn n to the right
    if balance < -1:                                   ## Is the right side too deep?
        if x < n.right.val:                            ## Does the right side lean to the left?
            n.right = rotate_right(n.right)            ## First turn the child
        return rotate_left(n)                          ## Then turn n to the left
    return n                                           ## Everything is in balance`,
  input: [ints('a', 'Put these numbers in, one by one', [1, 2, 3, 6, 5, 4], { n: [1, 9], uniq: 1 })],
  run([a], f) {
    let root = null, id = 0; const H = n => (n ? n.h : 0), up = n => (n.h = 1 + Math.max(H(n.l), H(n.r))); const rr = y => { const x = y.l; y.l = x.r; x.r = y; up(y); up(x); return x; }, rl = y => { const x = y.r; y.r = x.l; x.l = y; up(y); up(x); return x; };
    const bd = (n, o = {}) => { if (n) { o[n.k] = (H(n.l) - H(n.r) > 0 ? '+' : '') + (H(n.l) - H(n.r)); bd(n.l, o); bd(n.r, o); } return o; }; const W = x => [Tr('small numbers: balance = left height − right height', root, { badge: bd(root), st: mk(x || {}) })];
    for (const x of a) {
      const nw = { k: id++, v: x, l: null, r: null, h: 1 }; if (!root) { root = nw; f(3, `The tree is empty. ${x} is the top node.`, W({ hit: nw.k }), { x }); continue; }
      const path = []; let n = root; while (n) { path.push([n, x < n.v ? 'l' : 'r']); n = n[x < n.v ? 'l' : 'r']; } path.at(-1)[0][path.at(-1)[1]] = nw; for (const [p] of [...path].reverse()) up(p); f(3, `${x} walks down and gets its place.`, W({ hit: nw.k, cmp: path.map(p => p[0].k) }), { x });
      for (let q = path.length - 1; q >= 0; q--) { const [p] = path[q]; up(p); const balance = H(p.l) - H(p.r); if (Math.abs(balance) < 2) continue; const hang = r => { if (q === 0) root = r; else path[q - 1][0][path[q - 1][1]] = r; }; f(balance > 1 ? 10 : 14, `Node ${p.v} is out of balance: ${balance}. The ${balance > 1 ? 'left' : 'right'} side is too deep.`, W({ bad: p.k }), { x, balance }); if (balance > 1) { if (x > p.l.v) { p.l = rl(p.l); f(12, 'There is a bend. First turn the child to the left.', W({ bad: p.k, move: p.l.k }), { x, balance }); } hang(rr(p)); f(13, `Turn ${p.v} to the right. The tree is in balance again.`, W({ hit: p.k }), { x, balance }, 'b'); } else { if (x < p.r.v) { p.r = rr(p.r); f(16, 'There is a bend. First turn the child to the right.', W({ bad: p.k, move: p.r.k }), { x, balance }); } hang(rl(p)); f(17, `Turn ${p.v} to the left. The tree is in balance again.`, W({ hit: p.k }), { x, balance }, 'b'); } for (let z = q - 1; z >= 0; z--) up(path[z][0]); break; }
    }
    f(0, `${plural(a.length, 'number')}, but only ${plural(H(root), 'level')}.`, W(), {}); const o = []; (function g(n) { if (!n) { o.push(null); return; } o.push(n.v); g(n.l); g(n.r); })(root); return o;
  },
});

V('segment-tree', 'segment-trees', 'Sums of any part, very quickly', {
  idea: 'Every box knows the sum of its part. For a question you only use the few boxes that fit.',
  code: `
def range_sum(a, l, r):                                    ## The sum from place l to place r
    tree = [0] * (4 * len(a))                              ## Enough boxes for the tree
    def build(node, lo, hi):                               ## This box is for places lo to hi
        if lo == hi:                                       ## Only one number?
            tree[node] = a[lo]                             ## The box holds this number
            return                                         ## Go back
        mid = (lo + hi) // 2                               ## Cut the part in half
        build(2 * node, lo, mid)                           ## Build the left box
        build(2 * node + 1, mid + 1, hi)                   ## Build the right box
        tree[node] = tree[2 * node] + tree[2 * node + 1]   ## Add the two boxes
    def ask(node, lo, hi):                                 ## How much does this box give?
        if r < lo or hi < l:                               ## Completely outside?
            return 0                                       ## Then nothing
        if l <= lo and hi <= r:                            ## Completely inside?
            return tree[node]                              ## Use the whole box
        mid = (lo + hi) // 2                               ## Partly inside: ask both halves
        return ask(2 * node, lo, mid) + ask(2 * node + 1, mid + 1, hi)   ## and add
    build(1, 0, len(a) - 1)                                ## Build the tree once
    return ask(1, 0, len(a) - 1)                           ## Answer the question`,
  input: [ints('a', 'Numbers', [2, 5, 1, 4, 9, 3], { n: [1, 8] }), int('l', 'From place', 1, 0, 7), int('r', 'To place', 4, 0, 7)],
  check: ([a, l, r]) => (r >= a.length || l > r ? `Use places 0 to ${a.length - 1}, and "from" must not be bigger than "to".` : ''),
  run([a, l, r], f) {
    const tree = {}, badge = {}; const mkT = (k, lo, hi) => { badge[k] = lo === hi ? `${lo}` : `${lo}–${hi}`; if (lo === hi) return { k, v: '', l: null, r: null }; const m = (lo + hi) >> 1; return { k, v: '', l: mkT(2 * k, lo, m), r: mkT(2 * k + 1, m + 1, hi) }; }; const root = mkT(1, 0, a.length - 1); const use = [], no = [], path = []; const W = (c, s = 'cur', q) => { const t = Tr('small numbers: the places of this box', root, { badge, st: mk({ [s]: c ?? null, hit: use, out: no, cmp: path }) }); t.nodes.forEach(n => (n.v = tree[n.k] ?? '')); return [A('a', a, { size: 42, ...(q ? { win: [l, r] } : {}) }), t]; };
    f(2, 'All boxes are empty.', W(), { l, r }); const build = (k, lo, hi) => { if (lo === hi) { tree[k] = a[lo]; f(5, `This box is only for place ${lo}. It holds ${a[lo]}.`, W(k), { node: k, lo, hi }); return; } const mid = (lo + hi) >> 1; build(2 * k, lo, mid); build(2 * k + 1, mid + 1, hi); tree[k] = tree[2 * k] + tree[2 * k + 1]; f(10, `Places ${lo} to ${hi}: ${tree[2 * k]} + ${tree[2 * k + 1]} = ${tree[k]}.`, W(k), { node: k, lo, hi, mid }); }; build(1, 0, a.length - 1);
    const ask = (k, lo, hi) => { if (r < lo || hi < l) { no.push(k); f(13, `Box ${lo}–${hi} is completely outside. It gives 0.`, W(null, 'cur', 1), { node: k, lo, hi }); return 0; } if (l <= lo && hi <= r) { use.push(k); f(15, `Box ${lo}–${hi} is completely inside. Use its sum: ${tree[k]}.`, W(null, 'cur', 1), { node: k, lo, hi }); return tree[k]; } path.push(k); f(16, `Box ${lo}–${hi} is partly inside. Ask both halves.`, W(k, 'cur', 1), { node: k, lo, hi, mid: (lo + hi) >> 1 }); const m = (lo + hi) >> 1; return ask(2 * k, lo, m) + ask(2 * k + 1, m + 1, hi); }; const s = ask(1, 0, a.length - 1);
    f(19, `The sum from place ${l} to ${r} is ${s}. Only ${plural(use.length, 'box').replace('boxs', 'boxes')} needed.`, W(null, 'cur', 1), { l, r }); return s;
  },
});

V('bellman-ford', 'more-shortest-paths', 'Shortest ways, even with minus roads', {
  idea: 'Look at all roads again and again. After (number of places − 1) rounds, every shortest way is found.', py: 'bf',
  code: `
def bellman_ford(n, roads, start):             ## roads: (a, b, cost), one direction only
    dist = [INF] * n                           ## No way known yet
    dist[start] = 0                            ## The start is 0 away
    for turn in range(n - 1):                  ## n - 1 rounds are enough
        for a, b, cost in roads:               ## Look at every road
            if dist[a] + cost < dist[b]:       ## Is the way over a shorter?
                dist[b] = dist[a] + cost       ## Write it down
    return dist                                ## All shortest distances`,
  input: [edges('E', 'Roads with cost (0-1:4, minus is allowed)', [[0, 1, 4], [0, 2, 5], [2, 1, -3], [1, 3, 2]], { w: 1, dir: 1, neg: 1, max: 5 }), int('start', 'Start at', 0, 0, 5)],
  check: ([E, s]) => { const n = Math.max(...E.flatMap(e => [e[0], e[1]])) + 1; if (s >= n) return 'The start must be one of the places.'; const d = Array(n).fill(0); for (let k = 0; k < n; k++) { let ch = 0; for (const [a, b, c] of E) if (d[a] + c < d[b]) { d[b] = d[a] + c; ch = 1; } if (!ch) return ''; } return 'These roads have a circle that costs less than 0. Then there is no shortest way.'; },
  run([E, start], f) {
    const n = Math.max(...E.flatMap(e => [e[0], e[1]])) + 1, dist = range(0, n).map(() => Infinity), N = circle(n); dist[start] = 0; const W = (e, s, x) => [GR(N, E, { label: 'small numbers: distance from the start', dir: 1, h: 240, st: mk(x || {}), est: e ? { [`${e[0]}-${e[1]}`]: s } : {}, badge: { ...dist } }), A('dist', dist, { size: 42 })];
    f(3, `The start ${start} is 0 away. The others: ∞.`, W(null, '', { hit: start }), { start }); for (let turn = 0; turn < n - 1; turn++) { let ch = 0; for (const [a, b, cost] of E) { const nd = dist[a] + cost, ok = nd < dist[b]; if (ok) { const o = dist[b]; dist[b] = nd; ch = 1; f(7, `Round ${turn + 1}: over ${a} to ${b} costs ${dist[a]} + (${cost}) = ${nd}. ${o === Infinity ? 'The first way!' : `Better than ${o}.`}`, W([a, b], 'hit', { cur: a, hit: b }), { turn, a, b, cost }); } else f(6, dist[a] === Infinity ? `Round ${turn + 1}: we cannot reach ${a} yet.` : `Round ${turn + 1}: road ${a} to ${b} gives nothing better.`, W([a, b], 'cur', { cur: a }), { turn, a, b, cost }); } } f(8, 'All rounds are done.', W(), {}); return dist;
  },
});

V('scc', 'strongly-connected-components', 'Who can reach each other in both directions?', {
  idea: 'Walk once and write down the order in which you finish. Then turn all arrows around and walk again, last one first.', py: 'dgraph',
  code: `
def groups(graph):                                 ## Groups where everybody reaches everybody
    seen, order = set(), []                        ## Visited places, and the order of finishing
    def go(v):                                     ## Walk 1: follow the arrows
        seen.add(v)                                ## Visit v
        for w in graph[v]:                         ## All arrows from v
            if w not in seen:                      ## A new place?
                go(w)                              ## Go there
        order.append(v)                            ## v is finished: write it down
    for v in graph:                                ## Start from every place
        if v not in seen:                          ## that is still new
            go(v)                                  ## Walk
    back = {v: [] for v in graph}                  ## The same graph with turned arrows
    for v in graph:                                ## For every arrow
        for w in graph[v]:                         ## v -> w
            back[w].append(v)                      ## write w -> v
    seen.clear()                                   ## Forget the visits
    out = []                                       ## The groups
    def collect(v, group):                         ## Walk 2: follow the turned arrows
        seen.add(v)                                ## Visit v
        group.append(v)                            ## v belongs to this group
        for w in back[v]:                          ## All turned arrows from v
            if w not in seen:                      ## A new place?
                collect(w, group)                  ## It belongs to the group too
    for v in reversed(order):                      ## The one that finished last comes first
        if v not in seen:                          ## Still without a group?
            out.append([])                         ## Start a new group
            collect(v, out[-1])                    ## Collect everybody
    return out                                     ## All groups`,
  input: [edges('E', 'Arrows', [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 3]], { dir: 1, max: 6 })],
  run([E], f) {
    const g = adj(E, 1), n = Object.keys(g).length, N = circle(n), seen = new Set(), ord = [], out = []; let R = E; const W = (c, d) => [GR(N, R, { dir: 1, h: 240, st: mk({ cur: c ?? null, done: d ?? ord, cmp: [...seen] }) }), D('order of finishing', ord, { empty: 'nothing yet' }), ...(out.length ? [D('groups', out.map(o => `[${o.join(', ')}]`))] : [])];
    const go = v => { seen.add(v); f(4, `Walk 1: visit ${v}.`, W(v), { v }); for (const w of g[v]) if (!seen.has(w)) go(w); ord.push(v); f(8, `${v} is finished. Write it down.`, W(v), { v, order: [...ord] }); }; range(0, n).forEach(v => { if (!seen.has(v)) go(v); });
    const back = {}; range(0, n).forEach(v => (back[v] = [])); range(0, n).forEach(v => g[v].forEach(w => back[w].push(v))); R = E.map(([a, b]) => [b, a]); seen.clear(); f(16, 'Now turn all arrows around and forget the visits.', W(null, []), {});
    const all = []; const col = (v, gr) => { seen.add(v); gr.push(v); all.push(v); f(20, `Walk 2: ${v} belongs to this group.`, W(v, all), { v, group: [...gr] }); for (const w of back[v]) if (!seen.has(w)) col(w, gr); }; [...ord].reverse().forEach(v => { if (!seen.has(v)) { out.push([]); f(26, `${v} has no group yet. Start a new one.`, W(v, all), { v }); col(v, out.at(-1)); } });
    f(28, `There ${out.length === 1 ? 'is 1 group' : `are ${out.length} groups`}.`, W(null, all), {}); return out;
  },
});

V('matrix-chain', 'matrix-chain-multiplication', 'Where do you put the brackets?', {
  idea: 'Small groups first. For a bigger group, try every place for the last cut and keep the cheapest.',
  code: `
def best_cost(d):                                      ## Matrix i has d[i] rows and d[i + 1] columns
    n = len(d) - 1                                     ## So there are n matrices
    t = [[0] * n for _ in range(n)]                    ## One matrix alone costs 0
    for size in range(2, n + 1):                       ## Groups of 2, then 3, and so on
        for i in range(n - size + 1):                  ## The group starts at i
            j = i + size - 1                           ## and ends at j
            t[i][j] = min(t[i][k] + t[k + 1][j] + d[i] * d[k + 1] * d[j + 1] for k in range(i, j))   ## The cheapest last cut
    return t[0][n - 1]                                 ## The cost for all matrices`,
  input: [ints('d', 'Sizes', [2, 3, 4, 2, 5], { n: [3, 6], min: 1, max: 9 })],
  run([d], f) {
    const n = d.length - 1, t = range(0, n).map(() => range(0, n).map(() => 0)), fill = new Set(range(0, n).map(i => `${i},${i}`)), nm = range(0, n).map(i => 'M' + i); const W = x => [D('matrices', nm.map((m, i) => [m, `${d[i]}×${d[i + 1]}`])), G('row = first matrix, column = last matrix', t.map((r, i) => r.map((v, j) => (fill.has(`${i},${j}`) ? v : ''))), { rowh: nm, colh: nm, size: 52, st: mk(x || {}) })];
    f(3, `${n} matrices. One matrix alone costs nothing.`, W(), { n }); for (let size = 2; size <= n; size++) for (let i = 0; i + size <= n; i++) { const j = i + size - 1; const c = range(i, j).map(k => [t[i][k] + t[k + 1][j] + d[i] * d[k + 1] * d[j + 1], k]); const b = c.reduce((x, y) => (y[0] < x[0] ? y : x)); t[i][j] = b[0]; fill.add(`${i},${j}`); f(7, `M${i} to M${j}: ${c.map(([v, k]) => `cut after M${k} = ${v}`).join(', ')}. Best: ${b[0]}.`, W({ hit: `${i},${j}`, cmp: [`${i},${b[1]}`, `${b[1] + 1},${j}`] }), { size, i, j }); } f(8, `The cheapest way costs ${t[0][n - 1]} multiplications.`, W({ hit: `0,${n - 1}` }), {}); return t[0][n - 1];
  },
});
