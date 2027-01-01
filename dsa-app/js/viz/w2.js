// Weeks 2 and 3: sorting, searching, recursion, linked lists, fast and slow pointers.
import { V, A, B, L, S, T, Tr, range, mk, ints, int, plural } from './base.js';

const nums = (def, o) => [ints('a', 'Numbers', def, { n: [1, 8], ...o })];
const sorted = a => [A('a', a, { st: mk({ done: range(0, a.length) }) })];

V('bubble-sort', 'sorting', 'Bubble sort', {
  idea: 'Compare neighbours and swap them if they are in the wrong order. The biggest number bubbles to the end.',
  code: `
def bubble_sort(a):                                    ## Put a in order
    for end in range(len(a) - 1, 0, -1):               ## The last free place: from the end to the front
        for i in range(end):                           ## Walk up to that place
            if a[i] > a[i + 1]:                        ## Are these neighbours in the wrong order?
                a[i], a[i + 1] = a[i + 1], a[i]        ## Swap them
    return a                                           ## Everything is in order`,
  input: nums([5, 2, 8, 1, 4]),
  run([a], f) {
    a = [...a]; const n = a.length; const W = (e, x = {}) => [B('a', a, { st: mk({ ...x, done: range(e + 1, n) }) })];
    f(0, 'The numbers are mixed up.', W(n), {});
    for (let end = n - 1; end > 0; end--) { for (let i = 0; i < end; i++) { const bad = a[i] > a[i + 1]; f(4, `Is ${a[i]} bigger than ${a[i + 1]}? ${bad ? 'Yes: swap.' : 'No: leave them.'}`, W(end, { cur: [i, i + 1] }), { end, i }); if (bad) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; f(5, `${a[i + 1]} moves to the right.`, W(end, { move: [i, i + 1] }), { end, i }); } } f(2, `${a[end]} is at its right place now.`, W(end - 1), {}, 1); }
    f(6, 'Everything is in order.', sorted(a), {}); return a;
  },
});

V('selection-sort', 'sorting', 'Selection sort', {
  idea: 'Find the smallest number that is left. Put it at the front.',
  code: `
def selection_sort(a):                         ## Put a in order
    for i in range(len(a)):                    ## Fill the places from left to right
        small = i                              ## The smallest so far is at i
        for j in range(i + 1, len(a)):         ## Look at all numbers after it
            if a[j] < a[small]:                ## Is this one smaller?
                small = j                      ## Remember its place
        a[i], a[small] = a[small], a[i]        ## Swap the smallest to the front
    return a                                   ## Everything is in order`,
  input: nums([5, 2, 8, 1, 4]),
  run([a], f) {
    a = [...a]; const n = a.length; const W = (i, x = {}, ptr) => [B('a', a, { ptr, st: mk({ ...x, done: range(0, i) }) })];
    for (let i = 0; i < n; i++) { let small = i; f(3, `Which number belongs at place ${i}? Start with ${a[i]}.`, W(i, { hit: small }, { small, i }), { i, small }); for (let j = i + 1; j < n; j++) { const y = a[j] < a[small]; f(5, `Is ${a[j]} smaller than ${a[small]}? ${y ? 'Yes.' : 'No.'}`, W(i, { cur: j, hit: small }, { small, i, j }), { i, small, j }); if (y) { small = j; f(6, `Remember ${a[j]}.`, W(i, { hit: small }, { small, i }), { i, small, j }); } } [a[i], a[small]] = [a[small], a[i]]; f(7, `Put ${a[i]} at place ${i}.`, W(i, { move: [i, small] }), { i, small }); }
    f(8, 'Everything is in order.', sorted(a), {}); return a;
  },
});

V('insertion-sort', 'sorting', 'Insertion sort: like playing cards', {
  idea: 'Take the next card. Bigger cards move over, and the card slides into its place.',
  code: `
def insertion_sort(a):                 ## Put a in order
    for i in range(1, len(a)):         ## Take the cards one by one
        x = a[i]                       ## Hold card x in your hand
        j = i                          ## j is the free place
        while j > 0 and a[j - 1] > x:  ## Is the card on the left bigger?
            a[j] = a[j - 1]            ## It moves one place right
            j -= 1                     ## The free place moves left
        a[j] = x                       ## Put x into the free place
    return a                           ## Everything is in order`,
  input: nums([5, 2, 8, 1, 4]),
  run([a], f) {
    a = [...a]; const n = a.length; const W = (i, hole, x, s = {}) => [A('a', a.map((v, k) => (k === hole ? '' : v)), { st: mk({ ...s, done: range(0, i) }), ptr: hole >= 0 ? { j: hole } : {} }), A('x (in your hand)', [x], { noidx: 1 })];
    f(0, 'The first card alone is already in order.', [A('a', a, { st: { 0: 'done' } })], {});
    for (let i = 1; i < n; i++) { const x = a[i]; let j = i; f(4, `Take ${x} in your hand. Its place is free now.`, W(i, j, x), { i, x, j }); while (j > 0 && a[j - 1] > x) { a[j] = a[j - 1]; f(6, `${a[j]} is bigger than ${x}. It moves over.`, W(i + 1, j - 1, x, { move: j }), { i, x, j }); j--; f(7, `The free place is ${j}.`, W(i + 1, j, x), { i, x, j }); } a[j] = x; f(8, `Put ${x} at place ${j}.`, [A('a', a, { st: mk({ hit: j, done: range(0, i + 1) }) }), A('x (in your hand)', [''], { noidx: 1 })], { i, x, j }); }
    f(9, 'Everything is in order.', sorted(a), {}); return a;
  },
});

V('merge-sort', 'sorting', 'Merge sort: cut in half, then zip together', {
  idea: 'Cut the list until every piece has one number. Then join two sorted pieces: always take the smaller front number.',
  code: `
def merge_sort(a):                     ## Put a in order
    if len(a) <= 1:                    ## One number is always in order
        return a                       ## Nothing to do
    mid = len(a) // 2                  ## Find the middle
    left = merge_sort(a[:mid])         ## Sort the left half
    right = merge_sort(a[mid:])        ## Sort the right half
    out = []                           ## The joined list
    while left and right:              ## While both halves have numbers
        if left[0] <= right[0]:        ## Which front number is smaller?
            out.append(left.pop(0))    ## Take it from the left
        else:                          ## Or:
            out.append(right.pop(0))   ## Take it from the right
    return out + left + right          ## Add what is left over`,
  input: nums([6, 3, 8, 1, 7, 2]),
  run([a], f) {
    let P = [[...a]]; const all = (st, extra = []) => { const v = P.flat(), gap = []; let k = 0; P.forEach(p => { k += p.length; gap.push(k - 1); }); gap.pop(); return [A('all pieces', v, { noidx: 1, gap, st }), ...extra]; };
    const pos = q => P.slice(0, P.indexOf(q)).reduce((s, p) => s + p.length, 0);
    f(0, 'Start with the whole list.', all({}), {});
    const go = piece => {
      if (piece.length <= 1) { f(3, piece.length ? `${piece[0]} is alone. One number is always in order.` : 'An empty list is in order.', all(mk({ done: range(pos(piece), pos(piece) + piece.length) })), {}); return piece; }
      const mid = piece.length >> 1; let l = piece.slice(0, mid), r = piece.slice(mid); P.splice(P.indexOf(piece), 1, l, r); f(4, `Cut [${piece.join(', ')}] in the middle.`, all(mk({ cur: range(pos(l), pos(l) + l.length), cmp: range(pos(r), pos(r) + r.length) })), { mid });
      l = go(l); r = go(r); const X = [...l], Y = [...r], out = []; const at = pos(l), len = l.length + r.length; const W = (x = {}, y = {}) => all(mk({ cmp: range(at, at + len) }), [A('left', X, { noidx: 1, size: 40, st: x }), A('right', Y, { noidx: 1, size: 40, st: y }), A('out', out, { noidx: 1, size: 40, st: mk({ done: range(0, out.length) }) })]);
      f(7, `Now join [${l.join(', ')}] and [${r.join(', ')}].`, W(), {});
      while (X.length && Y.length) { const tl = X[0] <= Y[0]; f(9, `Compare the front numbers ${X[0]} and ${Y[0]}. ${tl ? X[0] : Y[0]} goes first.`, W({ 0: 'cur' }, { 0: 'cur' }), { left: [...X], right: [...Y], out: [...out] }); out.push(tl ? X.shift() : Y.shift()); f(tl ? 10 : 12, `Take ${out.at(-1)}.`, W(), { left: [...X], right: [...Y], out: [...out] }); }
      const m = [...out, ...X, ...Y]; P.splice(P.indexOf(l), 2, m); f(13, `${X.length + Y.length ? `One side is empty. Add the rest. ` : ''}This piece is in order: [${m.join(', ')}].`, all(mk({ done: range(at, at + len) })), {}); return m;
    };
    return go(P[0]);
  },
});

V('quick-sort', 'sorting', 'Quick sort: smaller left, bigger right', {
  idea: 'Choose one number, the pivot. Smaller numbers go to its left. Then the pivot is at its final place.',
  code: `
def quick_sort(a, lo=0, hi=None):      ## Sort a from place lo to place hi
    if hi is None:                     ## The first call takes the whole list
        hi = len(a) - 1                ## So hi is the last place
    if lo >= hi:                       ## One number or none?
        return a                       ## Then it is in order
    pivot = a[hi]                      ## The last number is the pivot
    i = lo                             ## The next place for a small number
    for j in range(lo, hi):            ## Look at all the other numbers
        if a[j] < pivot:               ## Smaller than the pivot?
            a[i], a[j] = a[j], a[i]    ## Put it on the left side
            i += 1                     ## The left side grows
    a[i], a[hi] = a[hi], a[i]          ## The pivot goes between small and big
    quick_sort(a, lo, i - 1)           ## Sort the small side
    quick_sort(a, i + 1, hi)           ## Sort the big side
    return a                           ## Finished`,
  input: nums([6, 3, 8, 1, 7, 4]),
  run([a], f) {
    a = [...a]; const n = a.length, done = new Set(); const W = (lo, hi, x = {}, ptr) => [B('a', a, { ptr, st: mk({ ...x, done: [...done], out: [...range(0, lo), ...range(hi + 1, n)] }) })];
    const go = (lo, hi) => {
      if (lo >= hi) { if (lo === hi) { done.add(lo); f(5, `${a[lo]} is alone, so it is in place.`, W(lo, hi), { lo, hi }); } return; }
      const pivot = a[hi]; let i = lo; f(6, `The pivot is ${pivot}.`, W(lo, hi, { cmp: hi }, { pivot: hi }), { lo, hi, pivot });
      for (let j = lo; j < hi; j++) { const y = a[j] < pivot; f(9, `Is ${a[j]} smaller than ${pivot}? ${y ? 'Yes: to the left side.' : 'No: it stays.'}`, W(lo, hi, { cur: j, cmp: hi, hit: range(lo, i) }, { i, j, pivot: hi }), { lo, hi, pivot, i, j }); if (y) { [a[i], a[j]] = [a[j], a[i]]; i++; f(11, `The left side now has ${plural(i - lo, 'number')}.`, W(lo, hi, { cmp: hi, hit: range(lo, i) }, { i, pivot: hi }), { lo, hi, pivot, i, j }); } }
      [a[i], a[hi]] = [a[hi], a[i]]; done.add(i); f(12, `${pivot} goes to place ${i}. That is its final place.`, W(lo, hi, { move: i }), { lo, hi, pivot, i }); go(lo, i - 1); go(i + 1, hi);
    };
    go(0, n - 1); f(15, 'Everything is in order.', sorted(a), {}); return a;
  },
});

V('linear-search', 'binary-search', 'Linear search: look at every number', {
  idea: 'Walk from left to right. It works on every list, but it can be slow.',
  code: `
def linear_search(a, target):      ## Where is target in a?
    for i, x in enumerate(a):      ## Look at every number x with its place i
        if x == target:            ## Is it the one?
            return i               ## Yes: give the place
    return -1                      ## Not found`,
  input: [ints('a', 'Numbers', [4, 2, 9, 7, 5]), int('target', 'Look for', 7, 0, 99)],
  run([a, target], f) {
    for (let i = 0; i < a.length; i++) { const x = a[i], W = s => [A('a', a, { ptr: { i }, st: mk({ [s]: i, out: range(0, i) }) })]; f(3, `Is ${x} the number ${target}? ${x === target ? 'Yes!' : 'No.'}`, W('cur'), { i, x }); if (x === target) { f(4, `Found at place ${i}, after ${plural(i + 1, 'look')}.`, W('hit'), { i, x }); return i; } }
    f(5, `${target} is not here. We looked at all ${a.length}.`, [A('a', a, { st: mk({ out: range(0, a.length) }) })], {}); return -1;
  },
});

V('binary-search', 'binary-search', 'Binary search: higher or lower?', {
  idea: 'Look at the middle. Every answer throws half of the numbers away. The list must be sorted.',
  code: `
def binary_search(a, target):      ## a is sorted. Where is target?
    lo, hi = 0, len(a) - 1         ## The number can be anywhere from lo to hi
    while lo <= hi:                ## While there is something to look at
        mid = (lo + hi) // 2       ## Take the middle
        if a[mid] == target:       ## Is it the one?
            return mid             ## Yes: give the place
        if a[mid] < target:        ## Is the middle too small?
            lo = mid + 1           ## Throw the left half away
        else:                      ## Is it too big?
            hi = mid - 1           ## Throw the right half away
    return -1                      ## Nothing left: not found`,
  input: [ints('a', 'Numbers (I sort them for you)', [2, 5, 8, 12, 16, 23, 38, 56, 72], { sort: 1, n: [1, 11] }), int('target', 'Look for', 23, 0, 99)],
  run([a, target], f) {
    let lo = 0, hi = a.length - 1, c = 0; const W = (x = {}, mid) => [A('a', a, { ptr: { lo, ...(mid === undefined ? {} : { mid }), hi }, st: mk({ ...x, out: [...range(0, lo), ...range(hi + 1, a.length)] }) })];
    f(2, `${target} can be anywhere from place ${lo} to ${hi}.`, W(), { lo, hi });
    while (lo <= hi) { const mid = (lo + hi) >> 1; c++; f(4, `The middle is place ${mid}. The number there is ${a[mid]}.`, W({ cur: mid }, mid), { lo, hi, mid }); if (a[mid] === target) { f(6, `Found ${target} after only ${plural(c, 'look')}.`, W({ hit: mid }, mid), { lo, hi, mid }); return mid; } if (a[mid] < target) { lo = mid + 1; f(8, `${a[mid]} is too small. Throw it and everything on its left away.`, W(), { lo, hi, mid }); } else { hi = mid - 1; f(10, `${a[mid]} is too big. Throw it and everything on its right away.`, W(), { lo, hi, mid }); } }
    f(11, `Nothing is left. ${target} is not in the list.`, W(), { lo, hi }); return -1;
  },
});

V('factorial', 'recursion', 'Factorial: calls wait in a pile', {
  idea: 'Every call gives a smaller job to a copy of itself and waits. The smallest job answers at once. Then the answers come back.',
  code: `
def fact(n):               ## Multiply n × (n-1) × ... × 1
    if n <= 1:             ## Is the job tiny?
        return 1           ## Then the answer is 1. This stops the calls
    small = fact(n - 1)    ## Give the smaller job to a copy, and wait
    return n * small       ## Use its answer`,
  input: [int('n', 'n', 4, 0, 8)],
  run([n], f) {
    const st = []; const W = (s) => [S('call stack: the top one is working', st, { wide: 1, st: mk({ [s]: st.length - 1 }) })];
    const go = n => { st.push(`fact(${n})`); f(2, n <= 1 ? `fact(${n}): the job is tiny.` : `fact(${n}): too big to answer now.`, W('cur'), { n }); let r; if (n <= 1) { r = 1; st[st.length - 1] += ' = 1'; f(3, 'It answers at once: 1.', W('hit'), { n }); } else { f(4, `Ask a copy: what is fact(${n - 1})? fact(${n}) waits.`, W('cmp'), { n }, 'b'); const small = go(n - 1); r = n * small; st[st.length - 1] += ` = ${n} × ${small} = ${r}`; f(5, `The answer came back. ${n} × ${small} = ${r}.`, W('hit'), { n, small }); } st.pop(); return r; };
    const r = go(n); f(0, `All calls are finished. The answer is ${r}.`, [T(`fact(${n}) = <b>${r}</b>`)], {}); return r;
  },
});

V('fib-tree', 'recursion', 'Fibonacci: the same question again and again', {
  idea: 'Each number is the sum of the two before it. The simple version asks the same small questions many times.',
  code: `
def fib(n):                ## The n-th Fibonacci number
    if n < 2:              ## fib(0) is 0 and fib(1) is 1
        return n           ## Answer at once
    one = fib(n - 1)       ## Ask for the number before
    two = fib(n - 2)       ## Ask for the one before that
    return one + two       ## Add them`,
  input: [int('n', 'n', 4, 0, 5)],
  run([n], f) {
    let id = 0, calls = 0; const mkT = n => ({ k: id++, v: n, l: n < 2 ? null : mkT(n - 1), r: n < 2 ? null : mkT(n - 2) }); const root = mkT(n), st = {}, badge = {}, vis = new Set();
    const cut = t => (t && vis.has(t.k) ? { ...t, l: cut(t.l), r: cut(t.r) } : null); const all = Tr('', root).nodes, place = Object.fromEntries(all.map(z => [z.k, z]));
    const W = () => { const t = Tr('every circle is one call fib(n)', cut(root) || root, { st: { ...st }, badge: { ...badge } }); t.nodes = all.map(z => ({ ...place[z.k] })).filter(z => vis.has(z.k)); return [t]; };
    const go = t => { const n = t.v; vis.add(t.k); calls++; st[t.k] = 'cur'; f(2, `fib(${n}) is called.`, W(), { n }); if (n < 2) { st[t.k] = 'done'; badge[t.k] = '= ' + n; f(3, `It answers ${n} at once.`, W(), { n }); return n; } st[t.k] = 'cmp'; const one = go(t.l); f(4, `fib(${n - 1}) gave ${one}. Now fib(${n}) asks for fib(${n - 2}).`, W(), { n, one }); const two = go(t.r); st[t.k] = 'done'; badge[t.k] = '= ' + (one + two); f(6, `fib(${n}) = ${one} + ${two} = ${one + two}.`, W(), { n, one, two }); return one + two; };
    const r = go(root); f(0, `The answer is ${r}. It took ${plural(calls, 'call')}. With a notebook for old answers (1-D DP) it is much faster.`, W(), {}); return r;
  },
});

const nx = a => a.map((_, i) => (i + 1 < a.length ? i + 1 : null));
V('list-reverse', 'linked-lists', 'Turn a linked list around', {
  idea: 'Walk through and turn every arrow. Save the next box first, or you lose the rest.', py: 'll',
  code: `
def reverse(head):             ## head is the first box
    prev = None                ## Behind the first box there is nothing
    cur = head                 ## Start at the first box
    while cur:                 ## As long as we stand on a box
        nxt = cur.next         ## Save the next box
        cur.next = prev        ## Turn the arrow around
        prev = cur             ## prev steps forward
        cur = nxt              ## cur steps forward
    return prev                ## prev is the new first box`,
  input: [ints('a', 'Values', [1, 2, 3, 4], { n: [1, 7], uniq: 1 })],
  run([a], f) {
    const next = nx(a), n = a.length; let prev = -1, cur = 0, nxt; const val = i => (i < 0 || i >= n ? null : a[i]); const W = (x = {}, est) => [L('', a, next, { ptr: { prev, cur, ...(nxt === undefined ? {} : { nxt }) }, st: mk({ ...x, done: range(0, prev + 1) }), est })];
    f(3, 'cur stands on the first box. prev is None.', W({ cur }), { prev: null, cur: val(cur) });
    while (cur < n) { nxt = cur + 1; f(5, nxt < n ? `Save the next box: ${a[nxt]}.` : 'The next box is None. Save that.', W({ cur }), { prev: val(prev), cur: val(cur), nxt: val(nxt) }); next[cur] = prev < 0 ? null : prev; f(6, prev < 0 ? `Turn the arrow of ${a[cur]}. It points to None now.` : `Turn the arrow. ${a[cur]} points back to ${a[prev]}.`, W({ move: cur }, { [cur]: 'hit' }), { prev: val(prev), cur: val(cur), nxt: val(nxt) }); prev = cur; f(7, 'prev steps forward.', W({ cur }), { prev: val(prev), cur: val(cur), nxt: val(nxt) }); cur = nxt; f(8, cur < n ? 'cur steps forward.' : 'cur is None now.', W({ cur: cur < n ? cur : null }), { prev: val(prev), cur: val(cur), nxt: val(nxt) }); }
    f(9, `Finished. The new first box is ${a[prev]}.`, W(), { prev: val(prev), cur: null }); return [...a].reverse();
  },
});

V('list-delete', 'linked-lists', 'Take one box out of a linked list', {
  idea: 'You do not move any boxes. One arrow jumps over the box you do not want.', py: 'll',
  code: `
def delete(head, x):                   ## Take out the first box with value x
    dummy = ListNode(0, head)          ## A fake box in front, so the first box is not special
    cur = dummy                        ## Start at the fake box
    while cur.next:                    ## As long as there is a next box
        if cur.next.val == x:          ## Is the next box the one?
            cur.next = cur.next.next   ## The arrow jumps over it
            break                      ## Finished
        cur = cur.next                 ## If not, step forward
    return dummy.next                  ## The real first box`,
  input: [ints('a', 'Values', [4, 7, 2, 9], { n: [1, 6], uniq: 1, min: 1 }), int('x', 'Take out', 2, 1, 99)],
  run([a, x], f) {
    const v = ['0', ...a], next = nx(v); let cur = 0; const val = i => (i === 0 ? 0 : a[i - 1]); const W = (s = {}, est) => [L('the first box (0) is the dummy', v, next, { ptr: { cur }, st: mk({ ...s, out: 0 }), est })];
    f(3, 'cur starts on the fake box.', W({ cur }), { x, cur: 0 });
    while (next[cur] !== null) { const t = next[cur]; const y = v[t] === x; f(5, `Is the next box ${x}? It is ${v[t]}. ${y ? 'Yes!' : 'No.'}`, W({ [y ? 'bad' : 'cmp']: t, cur }), { x, cur: val(cur) }); if (y) { next[cur] = next[t]; f(6, `The arrow jumps over ${x}. Now nobody points to it.`, W({ bad: t, cur }, { [cur]: 'hit' }), { x, cur: val(cur) }); break; } cur = t; f(8, 'Step forward.', W({ cur }), { x, cur: val(cur) }); }
    const o = []; for (let i = next[0]; i !== null; i = next[i]) o.push(v[i]); f(9, o.length ? `The list is now ${o.join(' → ')}.` : 'The list is empty now.', W({ done: o.map(z => v.indexOf(z)) }), { x }); return o;
  },
});

V('middle', 'fast-and-slow-pointers', 'Find the middle with two walkers', {
  idea: 'The fast walker takes two steps, the slow one takes one. When the fast one is at the end, the slow one is in the middle.', py: 'll', ret: 'val',
  code: `
def middle(head):                  ## Find the middle box
    slow = fast = head             ## Both start at the first box
    while fast and fast.next:      ## Can the fast one take two steps?
        slow = slow.next           ## One step
        fast = fast.next.next      ## Two steps
    return slow                    ## The slow one is in the middle`,
  input: [ints('a', 'Values', [1, 2, 3, 4, 5], { n: [1, 8], uniq: 1 })],
  run([a], f) {
    let slow = 0, fast = 0; const n = a.length, val = i => (i < n ? a[i] : null); const W = (x = {}) => [L('', a, nx(a), { ptr: { slow, fast }, st: mk({ ...x, cur: slow, cmp: fast < n ? fast : null }) })];
    f(2, 'Both walkers start at the first box.', W(), { slow: val(slow), fast: val(fast) });
    while (fast < n && fast + 1 < n) { slow++; f(4, 'The slow walker takes one step.', W(), { slow: val(slow), fast: val(fast) }); fast += 2; f(5, fast < n ? 'The fast walker takes two steps.' : 'The fast walker runs past the end.', W(), { slow: val(slow), fast: val(fast) }); }
    f(6, `The fast walker is at the end. The middle is ${a[slow]}.`, W({ hit: slow }), { slow: val(slow), fast: val(fast) }); return a[slow];
  },
});

V('cycle', 'fast-and-slow-pointers', 'Does the list run in a circle?', {
  idea: 'On a round track the faster runner always meets the slower one again. On a straight road they never meet.', py: 'cycle',
  code: `
def has_cycle(head):               ## Is there a circle?
    slow = fast = head             ## Both start at the first box
    while fast and fast.next:      ## Can the fast one take two steps?
        slow = slow.next           ## One step
        fast = fast.next.next      ## Two steps
        if slow is fast:           ## Do they stand on the same box?
            return True            ## Yes: there is a circle
    return False                   ## The fast one found the end: no circle`,
  input: [ints('a', 'Values', [1, 2, 3, 4, 5], { n: [1, 7], uniq: 1 }), int('pos', 'The last box points back to place (-1 = no circle)', 2, -1, 6)],
  check: ([a, p]) => (p >= a.length ? `Use -1 to ${a.length - 1}.` : ''),
  run([a, pos], f) {
    const next = nx(a), n = a.length; if (pos >= 0) next[n - 1] = pos; let slow = 0, fast = 0; const st = i => (i === null ? null : next[i]); const val = i => (i === null ? null : a[i]); const W = (x = {}) => [L('', a, next, { ptr: { slow: slow ?? n, fast: fast ?? n }, st: mk({ ...x, cur: slow, cmp: fast }) })];
    f(2, 'Both runners start at the first box.', W(), { slow: val(slow), fast: val(fast) });
    while (fast !== null && next[fast] !== null) { slow = st(slow); f(4, 'The slow runner takes one step.', W(), { slow: val(slow), fast: val(fast) }); fast = st(st(fast)); f(5, fast === null ? 'The fast runner is at the end.' : 'The fast runner takes two steps.', W(), { slow: val(slow), fast: val(fast) }); if (slow === fast) { f(7, `They meet at ${a[slow]}. There is a circle!`, W({ hit: slow }), { slow: val(slow), fast: val(fast) }); return true; } }
    f(8, 'The fast runner found the end. No circle.', W(), { slow: val(slow), fast: val(fast) }); return false;
  },
});
