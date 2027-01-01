// Weeks 3 and 4: stacks, queues, trees, heaps, backtracking, graphs, 1-D DP.
import { V, A, B, D, S, G, T, Tr, lay, full, range, mk, ints, int, word, plural } from './base.js';

V('brackets', 'stacks', 'Do the brackets fit together?', {
  idea: 'Put every opening bracket on a pile. A closing bracket must fit the one on top.',
  code: `
def is_valid(s):                                       ## Do the brackets in s fit?
    pairs = {")": "(", "]": "[", "}": "{"}             ## Which bracket closes which
    stack = []                                         ## An empty pile
    for ch in s:                                       ## Take each bracket
        if ch in pairs:                                ## Is it a closing one?
            if not stack or stack.pop() != pairs[ch]:  ## Pile empty, or the top one does not fit?
                return False                           ## Then it is wrong
        else:                                          ## It is an opening one
            stack.append(ch)                           ## Put it on the pile
    return not stack                                   ## Right only if the pile is empty`,
  input: [word('s', 'Brackets', '([]{})', { re: '^[()\\[\\]{}]+$', say: 'only the brackets ( ) [ ] { }', rnd: ['([])', '(()', '{[()]}', '([)]', '()[]{}', '(]'] })],
  run([s], f) {
    const P = { ')': '(', ']': '[', '}': '{' }, stack = []; const W = (i, x = 'cur', y = {}) => [A('s', s, { noidx: 1, size: 46, st: mk({ [x]: i ?? null, out: range(0, i ?? s.length) }) }), S('stack', stack, { st: y })];
    f(3, 'The pile is empty.', W(-1), { stack: [] });
    for (let i = 0; i < s.length; i++) { const ch = s[i]; if (P[ch]) { if (!stack.length) { f(6, `"${ch}" closes something, but the pile is empty.`, W(i, 'bad'), { ch }); f(7, 'So the brackets are wrong.', W(i, 'bad'), { ch }); return false; } const t = stack.at(-1), ok = t === P[ch]; f(5, `"${ch}" closes. It needs "${P[ch]}" on top. There is "${t}".`, W(i, 'cur', { [stack.length - 1]: ok ? 'hit' : 'bad' }), { ch, stack: [...stack] }); stack.pop(); if (!ok) { f(7, 'They do not fit. The brackets are wrong.', W(i, 'bad'), { ch }); return false; } f(6, 'It fits. Take it off the pile.', W(i, 'hit'), { ch, stack: [...stack] }); } else { stack.push(ch); f(9, `"${ch}" opens. Put it on the pile.`, W(i, 'cur', { [stack.length - 1]: 'cur' }), { ch, stack: [...stack] }); } }
    const ok = !stack.length; f(10, ok ? 'The pile is empty. Everything fits!' : 'Something is still open on the pile. Wrong.', W(), { stack: [...stack] }); return ok;
  },
});

V('ticket-line', 'queues', 'A line at a ticket window', {
  idea: 'New people stand at the back. The person at the front is served first.',
  code: `
def ticket_line(events):                       ## A number = a person comes. 0 = serve one person
    line = deque()                             ## An empty line
    served = []                                ## Who was served, in order
    for e in events:                           ## Take each event
        if e == 0:                             ## Serve somebody?
            if line:                           ## Is anybody waiting?
                served.append(line.popleft())  ## The first in the line goes out
        else:                                  ## Somebody comes
            line.append(e)                     ## Stand at the back
    return served                              ## In which order were they served?`,
  input: [ints('events', 'Events (0 = serve the next person)', [3, 8, 0, 5, 0, 0], { n: [1, 10], max: 50, rnd0: 1 })],
  run([ev], f) {
    const line = [], served = []; const W = (i, x) => [A('events', ev, { noidx: 1, size: 40, st: mk({ cur: i, out: range(0, i ?? ev.length) }) }), A('line (front is left)', line.length ? line : [''], { noidx: 1, st: x || {}, ptr: line.length > 1 ? { front: 0, back: line.length - 1 } : {} }), D('served', served, { empty: 'nobody yet' })];
    f(3, 'The line is empty.', W(-1), { line: [], served: [] });
    ev.forEach((e, i) => { if (e === 0) { if (line.length) { f(6, `${line[0]} is at the front, so ${line[0]} is next.`, W(i, { 0: 'cur' }), { e }); served.push(line.shift()); f(7, `${served.at(-1)} is served and leaves.`, W(i), { e, line: [...line], served: [...served] }); } else f(6, 'Nobody is waiting.', W(i), { e }); } else { line.push(e); f(9, `${e} comes and stands at the back.`, W(i, { [line.length - 1]: 'hit' }), { e, line: [...line] }); } });
    f(10, served.length ? `Served in this order: ${served.join(', ')}. First come, first served.` : 'Nobody was served.', W(), { served: [...served] }); return served;
  },
});

V('warmer-day', 'monotonic-stack', 'How long until a warmer day?', {
  idea: 'Days that still wait for a warmer day stay on the pile. A warm day answers all colder days on top.',
  code: `
def wait_days(t):                              ## t is the temperature of each day
    wait = [0] * len(t)                        ## The answers. 0 means: no warmer day
    stack = []                                 ## Days that are still waiting
    for i, x in enumerate(t):                  ## Day i has temperature x
        while stack and t[stack[-1]] < x:      ## Is today warmer than the day on top?
            j = stack.pop()                    ## That day gets its answer
            wait[j] = i - j                    ## It waited i - j days
        stack.append(i)                        ## Today waits now too
    return wait                                ## All answers`,
  input: [ints('t', 'Temperatures', [30, 28, 26, 29, 27, 33], { n: [1, 9], min: 1, max: 50 })],
  run([t], f) {
    const wait = t.map(() => 0), stack = []; const W = (i, x = {}) => [B('t', t, { h: 110, st: mk({ ...x, cur: i, cmp: stack }) }), A('wait', wait, { noidx: 1, size: 40, st: mk({ hit: x.hit ?? null }) }), S('stack (days)', stack)];
    f(3, 'Nobody is waiting yet.', W(), { wait: [...wait], stack: [] });
    t.forEach((x, i) => { f(4, `Day ${i}: ${x} degrees.`, W(i), { i, x }); while (stack.length && t[stack.at(-1)] < x) { const j = stack.pop(); wait[j] = i - j; f(7, `${x} is warmer than day ${j} (${t[j]}). Day ${j} waited ${plural(i - j, 'day')}.`, W(i, { hit: j }), { i, x, j, wait: [...wait], stack: [...stack] }); } stack.push(i); f(8, `Day ${i} waits on the pile now.`, W(i), { i, x, stack: [...stack] }); });
    f(9, stack.length ? 'The days still on the pile never get a warmer day. They stay 0.' : 'Every day has an answer.', W(), { wait: [...wait] }); return wait;
  },
});

const order = (id, name, idea, lines, when) => V(id, 'binary-trees', name, {
  idea, py: 'tree', code: `
def visit(root, out):              ## Walk through the tree and write the values into out
    if root is None:               ## Is there no node here?
        return                     ## Go back
${lines}`,
  input: [ints('a', 'Values, level by level', [4, 2, 6, 1, 3, 5, 7], { n: [1, 9] })],
  run([a], f) {
    const root = full(a), out = [], done = [], path = []; const LN = { node: 4 + when, l: when === 0 ? 5 : 4, r: when === 2 ? 5 : 6 }; const W = c => [Tr('', root, { st: mk({ cur: c ?? null, done, cmp: path }) }), A('out', out.length ? out : [''], { noidx: 1, size: 40 })];
    f(0, 'Start at the top.', W(0), {});
    const go = n => { if (!n) return; path.push(n.k); const say = () => { out.push(n.v); done.push(n.k); f(LN.node, `Write down ${n.v}.`, W(n.k), { out: [...out] }); }; if (when === 0) say(); if (n.l) f(LN.l, `First go left from ${n.v}.`, W(n.k), {}, 'b'); go(n.l); if (when === 1) say(); if (n.r) f(LN.r, `Now go right from ${n.v}.`, W(n.k), {}, 'b'); go(n.r); if (when === 2) say(); path.pop(); };
    go(root); f(0, `Finished: ${out.join(', ')}.`, W(), {}); return out;
  },
});
order('preorder', 'Preorder: node first', 'Write the node down, then go left, then go right.', `    out.append(root.val)           ## First the node
    visit(root.left, out)          ## Then everything on the left
    visit(root.right, out)         ## Then everything on the right`, 0);
order('inorder', 'Inorder: node in the middle', 'Go left, write the node down, then go right. In a BST this gives the sorted order.', `    visit(root.left, out)          ## First everything on the left
    out.append(root.val)           ## Then the node
    visit(root.right, out)         ## Then everything on the right`, 1);
order('postorder', 'Postorder: node last', 'Go left, go right, and write the node down at the end.', `    visit(root.left, out)          ## First everything on the left
    visit(root.right, out)         ## Then everything on the right
    out.append(root.val)           ## The node comes last`, 2);

V('tree-depth', 'binary-trees', 'How deep is the tree?', {
  idea: 'Every node asks its two children: how deep are you? It takes the bigger answer and adds 1.', py: 'tree',
  code: `
def depth(root):                   ## How many levels does this tree have?
    if root is None:               ## No node here?
        return 0                   ## Then the depth is 0
    left = depth(root.left)        ## Ask the left child
    right = depth(root.right)      ## Ask the right child
    return 1 + max(left, right)    ## The deeper side, plus this node`,
  input: [ints('a', 'Values, level by level', [8, 3, 10, 1, 6], { n: [1, 9] })],
  run([a], f) {
    const root = full(a), badge = {}, done = [], path = []; const W = c => [Tr('small numbers: the depth of that part', root, { st: mk({ cur: c ?? null, done, cmp: path }), badge: { ...badge, _: '' } })];
    const go = n => { if (!n) return 0; path.push(n.k); f(2, `Node ${n.v}: ask the children first.`, W(n.k), {}); const left = go(n.l), right = go(n.r); badge[n.k] = 1 + Math.max(left, right); done.push(n.k); f(6, `Node ${n.v}: left ${left}, right ${right}. So 1 + ${Math.max(left, right)} = ${badge[n.k]}.`, W(n.k), { left, right }); path.pop(); return badge[n.k]; };
    const r = go(root); f(0, `The tree has ${plural(r, 'level')}.`, W(), {}); return r;
  },
});

V('level-order', 'binary-trees', 'Level by level, with a queue', {
  idea: 'Write down one full level, and put the children into the line for the next round.', py: 'tree',
  code: `
def level_order(root):                                 ## The values, level by level
    out = []                                           ## The finished levels
    line = deque([root])                               ## The top node waits in the line
    while line:                                        ## As long as somebody waits
        level = []                                     ## A new level starts
        for _ in range(len(line)):                     ## Take everybody who waits now
            node = line.popleft()                      ## The first one in the line
            level.append(node.val)                     ## Write its value down
            if node.left: line.append(node.left)       ## The left child waits for the next round
            if node.right: line.append(node.right)     ## So does the right child
        out.append(level)                              ## This level is finished
    return out                                         ## All levels`,
  input: [ints('a', 'Values, level by level', [3, 9, 20, 15, 7], { n: [1, 9] })],
  run([a], f) {
    const root = full(a), out = [], line = [root], done = []; let level = []; const W = c => [Tr('', root, { st: mk({ cur: c ?? null, done, cmp: line.map(n => n.k) }) }), D('line', line.map(n => n.v)), D('out', out.map(l => `[${l.join(', ')}]`), { empty: 'nothing yet' })];
    f(3, 'The top node waits in the line.', W(), { out: [] });
    while (line.length) { level = []; const k = line.length; f(5, `A new level with ${plural(k, 'node')}.`, W(), { level: [] }); for (let q = 0; q < k; q++) { const n = line.shift(); level.push(n.v); done.push(n.k); f(8, `Take ${n.v} out of the line and write it down.`, W(n.k), { level: [...level] }); if (n.l) line.push(n.l); if (n.r) line.push(n.r); if (n.l) f(10, `Its children wait at the back: ${[n.l, n.r].filter(Boolean).map(z => z.v).join(', ')}.`, W(n.k), { level: [...level] }); } out.push(level); f(11, `Level finished: [${level.join(', ')}].`, W(), { level: [...level], out: out.map(l => [...l]) }); }
    f(12, 'The line is empty. All levels are done.', W(), {}); return out;
  },
});

const bst = a => { let id = 0, root = null; const put = (n, v) => { if (!n) return { k: id++, v, l: null, r: null }; if (v < n.v) n.l = put(n.l, v); else if (v > n.v) n.r = put(n.r, v); return n; }; a.forEach(v => (root = put(root, v))); return root; };
V('bst-search', 'bst', 'Search in a search tree', {
  idea: 'Smaller is left, bigger is right. At every node you throw one side away.', py: 'bst',
  code: `
def search(root, x):               ## Is x in the tree?
    while root:                    ## As long as there is a node
        if x == root.val:          ## Is it here?
            return True            ## Yes
        if x < root.val:           ## Is x smaller?
            root = root.left       ## Then it can only be on the left
        else:                      ## Is x bigger?
            root = root.right      ## Then it can only be on the right
    return False                   ## We fell out of the tree: not here`,
  input: [ints('a', 'Put these numbers in, one by one', [8, 3, 10, 1, 6, 14], { n: [1, 9], uniq: 1 }), int('x', 'Look for', 6, 0, 99)],
  run([a, x], f) {
    const root = bst(a); let n = root; const out = []; const all = t => (t ? [t.k, ...all(t.l), ...all(t.r)] : []); const W = s => [Tr('', root, { st: mk({ [s]: n ? n.k : null, out }) })];
    while (n) { if (n.v === x) { f(3, `Is ${x} here? Yes!`, W('hit'), { x }); f(4, `Found ${x}.`, W('hit'), { x }); return true; } const left = x < n.v; f(5, `${x} is ${left ? 'smaller' : 'bigger'} than ${n.v}. Go ${left ? 'left' : 'right'}.`, W('cur'), { x }); out.push(n.k, ...all(left ? n.r : n.l)); n = left ? n.l : n.r; f(left ? 6 : 8, n ? `Now we are at ${n.v}. The other side is thrown away.` : 'There is no node here.', W('cur'), { x }); }
    f(9, `${x} is not in the tree.`, W('cur'), { x }); return false;
  },
});
V('bst-insert', 'bst', 'Build a search tree', {
  idea: 'A new number walks down like in a search. Where the road ends, it gets its place.', py: 'bstbuild',
  code: `
def insert(root, x):                           ## Put x into the tree
    if root is None:                           ## Is this place free?
        return Node(x)                         ## Then x lives here
    if x < root.val:                           ## Is x smaller?
        root.left = insert(root.left, x)       ## Go to the left side
    elif x > root.val:                         ## Is x bigger?
        root.right = insert(root.right, x)     ## Go to the right side
    return root                                ## This part of the tree is ready`,
  input: [ints('a', 'Put these numbers in, one by one', [5, 3, 8, 1, 4, 9], { n: [1, 9] })],
  run([a], f) {
    let root = null, id = 0; const W = (c, s = 'cur') => [Tr('', root, { st: mk({ [s]: c ?? null }) })]; const show = o => f(...o);
    a.forEach(x => { if (!root) { root = { k: id++, v: x, l: null, r: null }; show([3, `The tree is empty. ${x} is the top node.`, W(0, 'hit'), { x }]); return; } let n = root; for (;;) { if (x === n.v) { show([8, `${x} is already here. Nothing to do.`, W(n.k), { x }]); return; } const s = x < n.v ? 'l' : 'r'; show([s === 'l' ? 4 : 6, `Insert ${x}: ${s === 'l' ? 'smaller' : 'bigger'} than ${n.v}, so go ${s === 'l' ? 'left' : 'right'}.`, W(n.k), { x }]); if (!n[s]) { n[s] = { k: id++, v: x, l: null, r: null }; show([3, `This place is free. ${x} lives here now.`, W(n[s].k, 'hit'), { x }]); return; } n = n[s]; } });
    f(0, 'Finished. Everything on the left is smaller, everything on the right is bigger.', W(), {}); const o = []; (function g(n) { if (!n) return; g(n.l); o.push(n.v); g(n.r); })(root); return o;
  },
});

const heapPush = (h, x) => { h.push(x); let i = h.length - 1; while (i > 0 && h[i] < h[(i - 1) >> 1]) { const p = (i - 1) >> 1; [h[i], h[p]] = [h[p], h[i]]; i = p; } };
const HW = (h, st, ptr) => [Tr('as a tree', h.length ? full(h) : null, { st }), A('as a list', h.length ? h : [''], { st, ptr, size: 42 })];
V('heap-push', 'heaps', 'Build a heap: small numbers swim up', {
  idea: 'The smallest number is always on top. A new number starts at the bottom and climbs while it is smaller than its parent.',
  code: `
def make_heap(nums):                               ## Put all numbers into a min-heap
    h = []                                         ## An empty heap
    for x in nums:                                 ## Take each number
        h.append(x)                                ## It starts at the bottom
        i = len(h) - 1                             ## i is its place
        while i > 0 and h[i] < h[(i - 1) // 2]:    ## Is it smaller than its parent?
            p = (i - 1) // 2                       ## p is the place of the parent
            h[i], h[p] = h[p], h[i]                ## Swap with the parent
            i = p                                  ## It climbed one level
    return h                                       ## The smallest is at place 0`,
  input: [ints('nums', 'Numbers', [5, 3, 8, 1, 2], { n: [1, 9] })],
  run([nums], f) {
    const h = []; f(2, 'The heap is empty.', HW(h, {}), { h: [] });
    nums.forEach(x => { h.push(x); let i = h.length - 1; f(5, `${x} starts at the bottom, at place ${i}.`, HW(h, mk({ cur: i })), { x, h: [...h], i }); while (i > 0 && h[i] < h[(i - 1) >> 1]) { const p = (i - 1) >> 1; f(7, `${h[i]} is smaller than its parent ${h[p]}.`, HW(h, mk({ cur: i, cmp: p })), { x, i, p }); [h[i], h[p]] = [h[p], h[i]]; f(8, 'Swap them.', HW(h, mk({ hit: p, move: i })), { x, h: [...h], i, p }); i = p; } f(6, i ? `${x} is not smaller than its parent ${h[(i - 1) >> 1]}. It stays.` : `${x} is at the top.`, HW(h, mk({ hit: i })), { x, i, h: [...h] }); });
    f(10, `The smallest number, ${h[0]}, is on top.`, HW(h, { 0: 'hit' }), { h: [...h] }); return h;
  },
});
V('heap-pop', 'heaps', 'Take the smallest out of a heap', {
  idea: 'Take the top. The last number jumps to the top and sinks down until it fits.', py: 'heap',
  code: `
def pop_smallest(h):                                   ## Take the smallest out of the heap h
    small = h[0]                                       ## The smallest is on top
    last = h.pop()                                     ## Take the last number out of the list
    if not h:                                          ## Was it the only one?
        return small                                   ## Then we are finished
    h[0] = last                                        ## Put the last number on top
    i = 0                                              ## It stands at place 0
    while 2 * i + 1 < len(h):                          ## As long as it has a child
        c = 2 * i + 1                                  ## c is the left child
        if c + 1 < len(h) and h[c + 1] < h[c]:         ## Is the right child smaller?
            c += 1                                     ## Then take the right child
        if h[i] <= h[c]:                               ## Is our number small enough?
            break                                      ## Then it stays here
        h[i], h[c] = h[c], h[i]                        ## If not: swap with the smaller child
        i = c                                          ## It sank one level
    return small                                       ## This was the smallest`,
  input: [ints('a', 'Numbers (I make a heap first)', [1, 3, 2, 7, 5, 4], { n: [1, 9] })],
  run([a], f) {
    const h = []; a.forEach(x => heapPush(h, x)); const small = h[0]; f(2, `The smallest number is on top: ${small}.`, HW(h, { 0: 'hit' }), { small, h: [...h] });
    const last = h.pop(); f(3, `Take the last number, ${last}, out of the list.`, HW(h, {}), { small, last, h: [...h] }); if (!h.length) { f(5, `It was the only number. The answer is ${small}.`, HW(h, {}), { small }); return small; }
    h[0] = last; let i = 0; f(6, `Put ${last} on top. It may be too big for this place.`, HW(h, { 0: 'cur' }), { small, last, h: [...h] });
    while (2 * i + 1 < h.length) { let c = 2 * i + 1; if (c + 1 < h.length && h[c + 1] < h[c]) { c++; f(11, `The smaller child is ${h[c]}, on the right.`, HW(h, mk({ cur: i, cmp: c })), { i, c }); } else f(9, `The smaller child is ${h[c]}.`, HW(h, mk({ cur: i, cmp: c })), { i, c }); if (h[i] <= h[c]) { f(12, `${h[i]} is not bigger than ${h[c]}. It stays here.`, HW(h, mk({ hit: i })), { i, c }); break; } [h[i], h[c]] = [h[c], h[i]]; f(14, `${h[c]} is bigger. Swap.`, HW(h, mk({ cur: c, move: i })), { i, c, h: [...h] }); i = c; }
    f(16, `The answer is ${small}. The new smallest, ${h[0]}, is on top.`, HW(h, { 0: 'hit' }), { small, h: [...h] }); return small;
  },
});

V('subsets', 'backtracking', 'All subsets: take it or leave it', {
  idea: 'For every number there are two choices: take it, or leave it. Try one, undo it, then try the other.',
  code: `
def subsets(nums):                 ## All ways to pick some of the numbers
    out, part = [], []             ## out: all answers. part: what we hold now
    def go(i):                     ## Decide about number i
        if i == len(nums):         ## Did we decide about every number?
            out.append(part[:])    ## Save a copy of what we hold
            return                 ## Go back
        part.append(nums[i])       ## Choice 1: take it
        go(i + 1)                  ## Decide about the next number
        part.pop()                 ## Undo: put it back
        go(i + 1)                  ## Choice 2: leave it
    go(0)                          ## Start with the first number
    return out                     ## All answers`,
  input: [ints('nums', 'Numbers', [1, 2, 3], { n: [1, 3], uniq: 1 })],
  run([nums], f) {
    let id = 0; const out = [], part = []; const mkT = (i, p) => ({ k: id++, v: i === nums.length ? `[${p}]` : '?', l: i < nums.length ? mkT(i + 1, [...p, nums[i]]) : null, r: i < nums.length ? mkT(i + 1, p) : null }); const root = mkT(0, []); (function lab(t, i) { if (!t) return; if (t.v === '?') t.v = nums[i] + '?'; lab(t.l, i + 1); lab(t.r, i + 1); })(root, 0);
    const done = [], path = []; const W = c => [Tr('left = take it, right = leave it', root, { box: nums.length < 4, st: mk({ cur: c ?? null, done, cmp: path }), gy: 52 }), D('part', part, { empty: '[ ]' }), D('out', out.map(o => `[${o.join(', ')}]`), { empty: 'nothing yet' })];
    f(2, 'We hold nothing yet.', W(), {});
    const go = (t, i) => { path.push(t.k); if (i === nums.length) { out.push([...part]); done.push(t.k); f(5, `Every number is decided. Save [${part.join(', ')}].`, W(t.k), { i }); path.pop(); return; } part.push(nums[i]); f(7, `Take ${nums[i]}.`, W(t.k), { i }); go(t.l, i + 1); part.pop(); f(9, `Undo: put ${nums[i]} back. Now leave it out.`, W(t.k), { i }); go(t.r, i + 1); done.push(t.k); path.pop(); };
    go(root, 0); f(12, `Finished: ${out.length} subsets. Two choices for each number.`, W(), {}); return out;
  },
});

V('queens', 'backtracking', 'Queens that do not attack each other', {
  idea: 'Put one queen in each row. If no place is safe, go one row back and move that queen.',
  code: `
def queens(n):                                         ## Put n queens on an n × n board
    cols = []                                          ## The column of the queen in each row
    def go(r):                                         ## Put a queen in row r
        if r == n:                                     ## Are all rows done?
            return True                                ## We have an answer
        for c in range(n):                             ## Try every column
            if all(c != k and abs(c - k) != r - i for i, k in enumerate(cols)):   ## Is it safe from all other queens?
                cols.append(c)                         ## Put the queen here
                if go(r + 1):                          ## Can we fill the other rows?
                    return True                        ## Yes: finished
                cols.pop()                             ## No: take the queen away again
        return False                                   ## No column works in this row
    go(0)                                              ## Start with the first row
    return cols                                        ## The column of every queen`,
  input: [int('n', 'Board size', 4, 1, 6)],
  run([n], f) {
    const cols = []; const W = (st = {}) => [G('', range(0, n).map(r => range(0, n).map(c => (cols[r] === c ? '♛' : ''))), { rowh: range(0, n), colh: range(0, n), size: 46, st: mk({ ...st, done: cols.map((c, r) => `${r},${c}`) }) })]; let back = 0;
    f(2, 'The board is empty.', W(), {});
    const go = r => { if (r === n) { f(5, 'Every row has a queen. This is an answer!', W(), {}); return true; } for (let c = 0; c < n; c++) { const bad = cols.map((k, i) => [i, k]).filter(([i, k]) => c === k || Math.abs(c - k) === r - i); if (bad.length) f(7, `Row ${r}, column ${c}: a queen attacks this place.`, W({ bad: `${r},${c}`, cmp: bad.map(z => z.join(',')) }), { r, c }); else { cols.push(c); f(8, `Row ${r}, column ${c} is safe. Put a queen here.`, W({ hit: `${r},${c}` }), { r, c }); if (go(r + 1)) return true; cols.pop(); back++; f(11, `That did not work out. Take the queen in row ${r} away.`, W({ bad: `${r},${c}` }), { r, c }); } } return false; };
    const ok = go(0); f(14, ok ? `Finished. We had to go back ${plural(back, 'time')}.` : `There is no answer for a ${n} × ${n} board.`, W(), {}); return cols;
  },
});

// Graph helpers. Edges: "0-1, 0-2". Neighbours are in order of their number.
export const adj = (E, dir, w) => { const g = {}; const n = Math.max(...E.flatMap(e => [e[0], e[1]])) + 1; range(0, n).forEach(i => (g[i] = [])); E.forEach(([a, b, c]) => { g[a].push(w ? [b, c] : b); if (!dir) g[b].push(w ? [a, c] : a); }); for (const k in g) g[k].sort((x, y) => (w ? x[0] - y[0] : x - y)); return g; };
export const layers = (g, s) => { const dist = { [s]: 0 }, q = [s]; while (q.length) { const v = q.shift(); for (const e of g[v]) { const u = Array.isArray(e) ? e[0] : e; if (!(u in dist)) { dist[u] = dist[v] + 1; q.push(u); } } } const max = Math.max(...Object.values(dist)); const R = []; Object.keys(g).forEach(k => (R[k in dist ? dist[k] : max + 1] ??= []).push(+k)); const N = []; R.forEach((r, y) => r.forEach((k, i) => N.push({ k, x: r.length === 1 ? 0.5 + (y % 2 ? 0.1 : 0) : i / (r.length - 1) * 0.84 + 0.08 + (y % 2 ? 0.05 : -0.03), y: R.length === 1 ? 0.5 : y / (R.length - 1) }))); return N; };
export const circle = n => range(0, n).map(k => ({ k, x: 0.5 + 0.48 * Math.sin((2 * Math.PI * k) / n), y: 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / n) }));
export const edges = (k, label, def, o = {}) => ({ k, label, type: 'edges', def, max: 7, ...o });
const GR = (nodes, E, o) => ({ t: 'graph', nodes, edges: E, ...o });
const DEF = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5]];

V('bfs', 'graph-bfs-and-dfs', 'BFS: walk in rings, like water', {
  idea: 'First the start, then all its neighbours, then the neighbours of those. A queue keeps the order.', py: 'graph',
  code: `
def bfs(graph, start):                     ## Visit everything, near places first
    seen = {start}                         ## Places we know already
    line = deque([start])                  ## Places that wait for a visit
    order = []                             ## The order of our visits
    while line:                            ## As long as somebody waits
        node = line.popleft()              ## Take the first in the line
        order.append(node)                 ## Visit it
        for nb in graph[node]:             ## Look at all its neighbours
            if nb not in seen:             ## Is this one new?
                seen.add(nb)               ## Now we know it
                line.append(nb)            ## It waits at the back
    return order                           ## The order of the visits`,
  input: [edges('E', 'Roads', DEF), int('start', 'Start at', 0, 0, 7)],
  check: ([E, s]) => (s > Math.max(...E.flat()) ? 'The start must be one of the places.' : ''),
  run([E, start], f) {
    const g = adj(E), N = layers(g, start), seen = new Set([start]), line = [start], ord = []; const W = (c, nb) => [GR(N, E, { st: mk({ cur: c ?? null, hit: nb ?? null, done: ord, cmp: line }) }), D('line', line), D('order', ord, { empty: 'nothing yet' })];
    f(3, `Start at ${start}. It waits in the line.`, W(), { start });
    while (line.length) { const node = line.shift(); ord.push(node); f(7, `Take ${node} from the front and visit it.`, W(node), { node, order: [...ord] }); for (const nb of g[node]) if (!seen.has(nb)) { seen.add(nb); line.push(nb); f(11, `${nb} is new. It goes to the back of the line.`, W(node, nb), { node, nb }); } else f(9, `${nb} is already known. Skip it.`, W(node), { node, nb }); }
    f(12, `The line is empty. The order was ${ord.join(', ')}.`, W(), { order: [...ord] }); return ord;
  },
});
V('dfs', 'graph-bfs-and-dfs', 'DFS: go deep, then come back', {
  idea: 'Follow one road to its end. Then go back to the last crossing and try the next road.', py: 'graph',
  code: `
def dfs(graph, node, seen=None):           ## Visit everything, one road to its end first
    if seen is None:                       ## The first call
        seen = []                          ## starts with an empty list
    seen.append(node)                      ## Visit this place
    for nb in graph[node]:                 ## Look at its neighbours
        if nb not in seen:                 ## Is this one new?
            dfs(graph, nb, seen)           ## Go there now, and come back later
    return seen                            ## The order of the visits`,
  input: [edges('E', 'Roads', DEF), int('start', 'Start at', 0, 0, 7)],
  check: ([E, s]) => (s > Math.max(...E.flat()) ? 'The start must be one of the places.' : ''),
  run([E, start], f) {
    const g = adj(E), N = layers(g, start), seen = [], path = [], est = {}; const W = c => [GR(N, E, { st: mk({ cur: c ?? null, cmp: path, done: seen }), est: { ...est } }), S('the road back', path), D('seen', seen, { empty: 'nothing yet' })];
    const go = node => { seen.push(node); path.push(node); f(4, `Visit ${node}.`, W(node), { node, seen: [...seen] }); for (const nb of g[node]) { if (!seen.includes(nb)) { est[`${node}-${nb}`] = est[`${nb}-${node}`] = 'hit'; f(7, `${nb} is new. Go there.`, W(node), { node, nb }, 'b'); go(nb); f(5, `Back at ${node}.`, W(node), {}, 1); } else f(6, `${nb} is already visited.`, W(node), { node, nb }); } path.pop(); };
    go(start); f(8, `Finished. The order was ${seen.join(', ')}.`, W(), { seen: [...seen] }); return seen;
  },
});
V('islands', 'graph-bfs-and-dfs', 'Count the islands on a map', {
  idea: 'Found land? Count one island and sink all of it, so you never count it again.',
  code: `
def count_islands(grid):                               ## 1 is land, 0 is water
    count = 0                                          ## Islands so far
    def sink(r, c):                                    ## Sink this island
        if not (0 <= r < len(grid) and 0 <= c < len(grid[0])):   ## Outside the map?
            return                                     ## Go back
        if grid[r][c] != 1:                            ## No land here?
            return                                     ## Go back
        grid[r][c] = 0                                 ## Turn land into water
        sink(r + 1, c)                                 ## Go down
        sink(r - 1, c)                                 ## Go up
        sink(r, c + 1)                                 ## Go right
        sink(r, c - 1)                                 ## Go left
    for r in range(len(grid)):                         ## Every row
        for c in range(len(grid[0])):                  ## Every place in the row
            if grid[r][c] == 1:                        ## Is there land?
                count += 1                             ## A new island
                sink(r, c)                             ## Sink all of it
    return count                                       ## How many islands?`,
  input: [{ k: 'grid', label: 'Map (rows of 0 and 1)', type: 'map', def: [[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1], [1, 0, 0, 0]] }],
  run([grid], f) {
    const g = grid.map(r => [...r]), own = {}; let count = 0; const land = () => { const o = {}; g.forEach((r, i) => r.forEach((v, j) => { if (v === 1) o[`${i},${j}`] = 'cmp'; })); return o; }; const W = (x = {}) => [G('blue = land, green = counted and sunk', g, { st: { ...land(), ...own, ...x } })];
    f(2, 'No island counted yet.', W(), { count });
    const sink = (r, c) => { if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] !== 1) return; g[r][c] = 0; own[`${r},${c}`] = 'done'; f(8, `Sink the land at row ${r}, column ${c}.`, W({ [`${r},${c}`]: 'hit' }), { r, c }); sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1); };
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) { if (g[r][c] === 1) { count++; f(16, `Land at row ${r}, column ${c}! Island number ${count}.`, W({ [`${r},${c}`]: 'cur' }), { count, r, c }); sink(r, c); } else f(15, `Row ${r}, column ${c}: no land.`, W({ [`${r},${c}`]: 'cur' }), { count, r, c }); }
    f(18, `The map has ${plural(count, 'island')}.`, W(), { count }); return count;
  },
});

V('stairs', '1-d-dp', 'Climbing stairs: 1 or 2 steps', {
  idea: 'You reach a stair from the one below or from two below. So add their two answers.',
  code: `
def climb(n):                                      ## How many ways are there to climb n stairs?
    ways = [1, 1]                                  ## One way for 0 stairs and one way for 1 stair
    for i in range(2, n + 1):                      ## Every other stair
        ways.append(ways[i - 1] + ways[i - 2])     ## From one below, or from two below
    return ways[n]                                 ## The answer for the last stair`,
  input: [int('n', 'Stairs', 6, 0, 10)],
  run([n], f) {
    const ways = [1, 1], N = Math.max(n, 1); const W = x => [A('ways', range(0, N + 1).map(k => ways[k] ?? ''), { st: mk(x || {}) })];
    f(2, 'For 0 or 1 stairs there is one way.', W({ done: [0, 1] }), { n, ways: [...ways] });
    for (let i = 2; i <= n; i++) { ways.push(ways[i - 1] + ways[i - 2]); f(4, `Stair ${i}: ${ways[i - 1]} + ${ways[i - 2]} = ${ways[i]} ways.`, W({ hit: i, cmp: [i - 1, i - 2] }), { n, i, ways: [...ways] }); }
    f(5, `There ${ways[n] === 1 ? 'is 1 way' : `are ${ways[n]} ways`} to climb ${plural(n, 'stair')}.`, W({ hit: n }), { n }); return ways[n];
  },
});
V('robber', '1-d-dp', 'Rob houses, but never two neighbours', {
  idea: 'At every house: skip it and keep the old best, or take it and add the best from two houses before.',
  code: `
def rob(a):                                                ## a is the money in each house
    best = [0, a[0]]                                       ## Best for no house, and for the first house
    for i in range(1, len(a)):                             ## Every other house
        best.append(max(best[i], best[i - 1] + a[i]))      ## Skip house i, or take it
    return best[-1]                                        ## The best for all houses`,
  input: [ints('a', 'Money in the houses', [2, 7, 9, 3, 1], { n: [1, 8] })],
  run([a], f) {
    const best = [0, a[0]]; const W = (i, x = {}, y = {}) => [A('a (money)', a, { st: mk(x) }), A('best', range(0, a.length + 1).map(k => best[k] ?? ''), { st: mk(y), names: range(0, a.length + 1).map(k => (k ? 'to ' + (k - 1) : '–')) })];
    f(2, `With only the first house you get ${a[0]}.`, W(0, { cur: 0 }, { hit: 1 }), { best: [...best] });
    for (let i = 1; i < a.length; i++) { const skip = best[i], take = best[i - 1] + a[i]; best.push(Math.max(skip, take)); f(4, `House ${i}: skip it = ${skip}, or take it = ${best[i - 1]} + ${a[i]} = ${take}. ${take > skip ? 'Take it.' : 'Skip it.'}`, W(i, { cur: i, bad: i - 1 }, { hit: i + 1, cmp: [i, i - 1] }), { i, best: [...best] }); }
    f(5, `The most money is ${best.at(-1)}.`, W(), { best: [...best] }); return best.at(-1);
  },
});
V('coins', '1-d-dp', 'The fewest coins', {
  idea: 'For every amount, try each coin as the last coin. The rest is a smaller amount that you solved before.',
  code: `
def min_coins(coins, amount):                          ## The fewest coins for this amount
    no = amount + 1                                    ## A number that means: not possible
    best = [0] + [no] * amount                         ## 0 coins for 0. All others: not possible yet
    for x in range(1, amount + 1):                     ## Every amount from 1 up
        for c in coins:                                ## Try every coin as the last one
            if c <= x and best[x - c] + 1 < best[x]:   ## Does the coin fit, and is this better?
                best[x] = best[x - c] + 1              ## Remember the better number
    return best[amount] if best[amount] < no else -1   ## The answer, or -1 if it is not possible`,
  input: [ints('coins', 'Coins', [1, 3, 4], { n: [1, 4], min: 1, max: 12, uniq: 1 }), int('amount', 'Amount', 6, 0, 11)],
  run([coins, amount], f) {
    const no = amount + 1, best = [0, ...range(0, amount).map(() => no)]; const W = x => [A('coins', coins, { noidx: 1, size: 40, st: mk({ cur: x?.c === undefined ? null : coins.indexOf(x.c) }) }), A('best (index = amount)', best.map(v => (v === no ? '–' : v)), { st: mk(x?.s || {}) })];
    f(3, 'Amount 0 needs 0 coins. We do not know the others yet.', W({ s: { done: 0 } }), { amount, no });
    for (let x = 1; x <= amount; x++) { for (const c of coins) { if (c > x) continue; const r = best[x - c], ok = r + 1 < best[x]; f(6, r === no ? `Amount ${x}: with coin ${c} last, ${x - c} is left. That is not possible.` : `Amount ${x}: coin ${c} plus the best for ${x - c} = ${r + 1} coin${r ? 's' : ''}.${ok ? ' Better!' : ' Not better.'}`, W({ c, s: { cur: x, cmp: x - c } }), { x, c }); if (ok) { best[x] = r + 1; f(7, `best for ${x} is now ${best[x]}.`, W({ c, s: { hit: x } }), { x, c, best: [...best] }); } } }
    const r = best[amount] < no ? best[amount] : -1; f(8, r < 0 ? `You cannot pay ${amount} with these coins.` : `${amount} needs ${plural(r, 'coin')}.`, W({ s: { hit: amount } }), { best: [...best] }); return r;
  },
});
