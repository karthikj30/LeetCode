// Weeks 1 and 2: Python basics, Big-O, arrays, strings, hashing, prefix sum, Kadane, two pointers, sliding window.
import { V, A, B, D, T, G, range, mk, ints, int, word, plural } from './base.js';

V('sum-loop', 'python-basics', 'A loop adds numbers', {
  idea: 'A loop takes the numbers one by one. A variable remembers the sum so far.',
  code: `
def total(a):          ## A small machine. It gets a list called a
    s = 0              ## s is the sum so far. It starts at 0
    for x in a:        ## Take the numbers one by one. Call each one x
        s = s + x      ## Add x to the sum
    return s           ## Give the sum back`,
  input: [ints('a', 'Numbers', [4, 1, 6, 3])],
  run([a], f) {
    let s = 0; f(2, 'Start with an empty purse. The sum s is 0.', [A('a', a)], { s });
    a.forEach((x, i) => {
      f(3, `Take the next number: ${x}.`, [A('a', a, { st: mk({ cur: i, done: range(0, i) }), ptr: { x: i } })], { s, x });
      s += x; f(4, `Add it: ${s - x} + ${x} = ${s}.`, [A('a', a, { st: mk({ cur: i, done: range(0, i) }), ptr: { x: i } })], { s, x });
    });
    f(5, `No numbers are left. The answer is ${s}.`, [A('a', a, { st: mk({ done: range(0, a.length) }) })], { s }); return s;
  },
});

V('digit-sum', 'python-basics', 'A while loop takes a number apart', {
  idea: 'n % 10 gives the last digit. n // 10 throws the last digit away.',
  code: `
def digit_sum(n):      ## Add the digits of n. For 472 that is 4 + 7 + 2
    s = 0              ## The sum starts at 0
    while n > 0:       ## As long as something is left of n, do this again
        s += n % 10    ## n % 10 is the last digit. Add it
        n = n // 10    ## n // 10 cuts the last digit off
    return s           ## Give the sum back`,
  input: [int('n', 'Number', 4725, 0, 9999999)],
  run([n], f) {
    let s = 0; const W = (st = {}) => [A('digits of n', n ? String(n).split('').map(Number) : [0], { noidx: 1, st })]; const last = () => String(n).length - 1;
    f(2, 'The sum starts at 0.', W(), { n, s });
    while (n > 0) {
      f(3, `n is ${n}. That is bigger than 0, so go on.`, W(), { n, s });
      s += n % 10; f(4, `The last digit is ${n % 10}. Now the sum is ${s}.`, W({ [last()]: 'cur' }), { n, s });
      n = Math.floor(n / 10); f(5, `Cut the last digit off. n is now ${n}.`, W(), { n, s });
    }
    f(3, 'n is 0. The loop stops.', W(), { n, s }); f(6, `The answer is ${s}.`, W(), { n, s }); return s;
  },
});

V('two-loops', 'big-o', 'A loop in a loop: n × n steps', {
  idea: 'Everybody shakes hands with everybody. Twice as many people means four times as many handshakes. We write O(n²).',
  code: `
def handshakes(a):         ## a is a list of people
    steps = 0              ## Count every step
    for x in a:            ## Take each person x
        for y in a:        ## x meets every person y
            steps += 1     ## One more step
    return steps           ## How many steps was it?`,
  input: [ints('a', 'People (numbers)', [1, 2, 3, 4], { n: [1, 6] })],
  run([a], f) {
    const n = a.length; let steps = 0; const done = []; const W = (i, j) => [G('x goes down, y goes right', a.map(() => a.map(() => '')), { rowh: a, colh: a, st: mk({ cur: i !== undefined && j !== undefined ? `${i},${j}` : null, done }) })];
    f(2, 'Nobody has met anybody yet.', W(), { steps });
    a.forEach((x, i) => { f(3, `Person ${x} starts to walk around.`, W(), { steps, x }); a.forEach((y, j) => { steps++; f(5, `${x} meets ${y}. That is step ${steps}.`, W(i, j), { steps, x, y }); done.push(`${i},${j}`); }); });
    f(6, `${n} people, ${n} × ${n} = ${steps} steps. One loop alone would need only ${plural(n, 'step')}.`, W(), { steps }); return steps;
  },
});

V('halving', 'big-o', 'Cut in half: very few steps', {
  idea: 'If you throw away half every time, even a big number is gone quickly. We write O(log n).',
  code: `
def halvings(n):       ## How often can I cut n in half?
    steps = 0          ## Count the cuts
    while n > 1:       ## More than one thing is left: go on
        n = n // 2     ## Throw half away
        steps += 1     ## That was one step
    return steps       ## How many cuts was it?`,
  input: [int('n', 'Start with', 64, 1, 1000000)],
  run([n], f) {
    let steps = 0; const hist = [n]; const W = () => [B('what is left after each cut', hist, { st: mk({ cur: hist.length - 1 }) })]; const n0 = n;
    f(2, `We have ${n} things.`, W(), { n, steps });
    while (n > 1) { const o = n; n = Math.floor(n / 2); f(4, `Throw half away: ${o} becomes ${n}.`, [B('what is left after each cut', [...hist, n], { st: mk({ cur: hist.length }) })], { n, steps }); hist.push(n); steps++; f(5, `That was cut number ${steps}.`, W(), { n, steps }); }
    f(6, `Only ${plural(steps, 'cut')} for ${n0} things.`, W(), { n, steps }); return steps;
  },
});

V('biggest', 'arrays', 'Find the biggest number', {
  idea: 'Walk through once and remember the best number you have seen.',
  code: `
def biggest(a):            ## Find the biggest number in a
    best = a[0]            ## The first number is the best so far
    for x in a[1:]:        ## Look at all the others
        if x > best:       ## Is this one bigger?
            best = x       ## Yes: remember it
    return best            ## This is the biggest`,
  input: [ints('a', 'Numbers', [5, 2, 8, 6, 9, 1])],
  run([a], f) {
    let best = a[0], bi = 0; const W = i => [A('a', a, { st: mk({ cur: i ?? null, hit: bi, out: range(0, i ?? a.length) }), ptr: { best: bi, ...(i !== undefined ? { x: i } : {}) } })];
    f(2, `Take the first number, ${best}, as the best so far.`, W(0), { best });
    for (let i = 1; i < a.length; i++) { const x = a[i]; f(4, `Is ${x} bigger than ${best}? ${x > best ? 'Yes!' : 'No. Keep ' + best + '.'}`, W(i), { best, x }); if (x > best) { best = x; bi = i; f(5, `Now the best is ${best}.`, W(i), { best, x }); } }
    f(6, `We saw every number once. The biggest is ${best}.`, W(), { best }); return best;
  },
});

V('insert-middle', 'arrays', 'Put a number in the middle', {
  idea: 'The places are in a fixed row. To put one in the middle, all numbers after it must move one step to the right.',
  code: `
def insert(a, i, x):           ## Put x at place i
    a.append(None)             ## Make one free place at the end
    j = len(a) - 1             ## j is the free place
    while j > i:               ## Until the free place is at i
        a[j] = a[j - 1]        ## Move the left neighbour one step right
        j -= 1                 ## The free place moves left
    a[i] = x                   ## Now put x in
    return a                   ## Finished`,
  input: [ints('a', 'Numbers', [3, 7, 1, 9], { n: [1, 8] }), int('i', 'Place', 1, 0, 8), int('x', 'New number', 5, 0, 99)],
  check: ([a, i]) => (i > a.length ? `The place can be 0 to ${a.length}.` : ''),
  run([a, i, x], f) {
    a = [...a]; a.push(null); f(2, 'Make one free place at the end.', [A('a', a)], { i, x });
    let j = a.length - 1; f(3, `The free place is at ${j}.`, [A('a', a, { ptr: { j, i }, st: mk({ cur: j }) })], { i, x, j });
    while (j > i) { a[j] = a[j - 1]; f(5, `Move ${a[j]} one step to the right.`, [A('a', a.map((v, k) => (k === j - 1 ? null : v)), { ptr: { j, i }, st: mk({ move: j }) })], { i, x, j }); j--; f(6, `Now the free place is at ${j}.`, [A('a', a.map((v, k) => (k === j ? null : v)), { ptr: { j, i }, st: mk({ cur: j }) })], { i, x, j }); }
    a[i] = x; f(7, `Place ${i} is free. Put ${x} in.`, [A('a', a, { ptr: { i }, st: mk({ hit: i }) })], { i, x, j });
    f(8, `${plural(a.length - 1 - i, 'number')} had to move. At the end of the list it would be 0.`, [A('a', a, { st: mk({ hit: i }) })], { i, x, j }); return a;
  },
});

V('reverse-word', 'strings', 'Turn a word around', {
  idea: 'Swap the first and the last letter. Then step inside from both ends.',
  code: `
def reverse(s):                                        ## Turn the word s around
    s = list(s)                                        ## A word cannot change, so make a list of letters
    left, right = 0, len(s) - 1                        ## One finger on each end
    while left < right:                                ## Until the fingers meet
        s[left], s[right] = s[right], s[left]          ## Swap the two letters
        left += 1                                      ## Left finger steps in
        right -= 1                                     ## Right finger steps in
    return "".join(s)                                  ## Glue the letters together again`,
  input: [word('s', 'Word', 'python')],
  run([w], f) {
    const s = w.split(''); let left = 0, right = s.length - 1; const W = (x = {}) => [A('s', s, { ptr: { left, right }, st: mk({ ...x, done: [...range(0, left), ...range(right + 1, s.length)] }) })];
    f(3, 'One finger on the first letter, one on the last.', W(), { left, right });
    while (left < right) { f(4, `Swap "${s[left]}" and "${s[right]}".`, W({ cur: [left, right] }), { left, right });[s[left], s[right]] = [s[right], s[left]]; f(5, 'Swapped.', W({ move: [left, right] }), { left, right }); left++; right--; f(7, 'Both fingers step inside.', W(), { left, right }); }
    f(8, `The fingers met. The word is now "${s.join('')}".`, [A('s', s, { st: mk({ done: range(0, s.length) }) })], { left, right }); return s.join('');
  },
});

V('same-letters', 'strings', 'Same letters? Count them', {
  idea: 'Count the letters of the first word. Then take them away with the second word.',
  code: `
def same_letters(s, t):                    ## Do s and t have the same letters?
    count = {}                             ## An empty table: letter -> how many
    for ch in s:                           ## Take each letter of the first word
        count[ch] = count.get(ch, 0) + 1   ## One more of this letter
    for ch in t:                           ## Now each letter of the second word
        if count.get(ch, 0) == 0:          ## Is this letter used up, or was it never there?
            return False                   ## Then the words are different
        count[ch] -= 1                     ## Take one away
    return len(s) == len(t)                ## Same length too? Then yes`,
  input: [word('s', 'First word', 'listen'), word('t', 'Second word', 'silent')],
  run([s, t], f) {
    const count = {}; const W = (i, j, ch) => [A('s', s, { noidx: 1, size: 44, st: mk({ cur: i, out: range(0, i ?? s.length) }) }), A('t', t, { noidx: 1, size: 44, st: mk({ cur: j, out: range(0, j ?? 0) }) }), D('count', count, { st: mk({ cur: ch }) })];
    f(2, 'Start with an empty table.', W(-1), {});
    [...s].forEach((ch, i) => { count[ch] = (count[ch] || 0) + 1; f(4, `"${ch}": we have ${count[ch]} now.`, W(i, null, ch), { ch, count: { ...count } }); });
    for (let j = 0; j < t.length; j++) { const ch = t[j]; if (!count[ch]) { f(6, `Is there a "${ch}" left? No.`, W(null, j, ch), { ch }); f(7, 'So the words do not have the same letters.', W(null, j, ch), { ch }); return false; } count[ch]--; f(8, `Take one "${ch}" away. ${count[ch]} left.`, W(null, j, ch), { ch, count: { ...count } }); }
    const ok = s.length === t.length; f(9, ok ? 'Everything is used up. Same letters!' : 'The first word has letters left over. Not the same.', W(null, t.length), {}); return ok;
  },
});

V('two-sum', 'hashing', 'Two Sum: have I seen the partner?', {
  idea: 'For every number, ask the dictionary: is the missing partner already here?',
  code: `
def two_sum(a, target):            ## Find two numbers that add up to target
    seen = {}                      ## A notebook: number -> its place
    for i, x in enumerate(a):      ## Walk through with place i and number x
        need = target - x          ## This partner is missing
        if need in seen:           ## Is it in the notebook?
            return [seen[need], i] ## Yes: give both places
        seen[x] = i                ## No: write x and its place down
    return []                      ## No pair found`,
  input: [ints('a', 'Numbers', [2, 9, 4, 7, 5], { n: [2, 9] }), int('target', 'Target', 11, 0, 198)],
  run([a, target], f) {
    const seen = new Map(); const W = (i, k, hit) => [A('a', a, { st: mk({ hit: hit || [], cur: i, out: range(0, i ?? a.length) }), ptr: i === undefined ? {} : { x: i } }), D('seen', [...seen], { empty: 'nothing yet', st: mk({ hit: k ?? null }) })]; const O = () => Object.fromEntries(seen);
    f(2, 'The notebook is empty.', W(), {});
    for (let i = 0; i < a.length; i++) {
      const x = a[i], need = target - x; f(4, `x is ${x}. The partner must be ${target} − ${x} = ${need}.`, W(i), { i, x, need });
      if (seen.has(need)) { f(5, `Is ${need} in the notebook? Yes!`, W(i, need, [seen.get(need), i]), { i, x, need }); const r = [seen.get(need), i]; f(6, `${need} + ${x} = ${target}. The places are ${r[0]} and ${r[1]}.`, W(i, need, r), { i, x, need }); return r; }
      f(5, `Is ${need} in the notebook? No.`, W(i), { i, x, need }); seen.set(x, i); f(7, `Write down: ${x} is at place ${i}.`, W(i, x), { i, x, need, seen: O() });
    }
    f(8, 'We looked at all numbers. There is no pair.', W(), {}); return [];
  },
});

V('hash-boxes', 'hashing', 'How a hash table finds a box', {
  idea: 'A small sum tells you the box: key % number of boxes. So you look in one box, not in all of them.',
  code: `
def put_all(keys, size):                  ## Put every key into one of the boxes
    boxes = [[] for _ in range(size)]     ## Make empty boxes
    for k in keys:                        ## Take each key
        i = k % size                      ## The rest of k / size is the box number
        if k not in boxes[i]:             ## Look only in this one box
            boxes[i].append(k)            ## Not there yet: put it in
    return boxes                          ## Finished`,
  input: [ints('keys', 'Keys', [15, 8, 22, 4, 11], { n: [1, 8] }), int('size', 'How many boxes', 7, 2, 9)],
  run([keys, size], f) {
    const boxes = range(0, size).map(() => []); const W = (n, i, s = 'cur') => [A('keys', keys, { noidx: 1, size: 44, st: mk({ cur: n ?? null, out: range(0, n ?? keys.length) }) }), G('boxes', boxes.map(b => range(0, Math.max(2, ...boxes.map(z => z.length))).map(q => b[q] ?? '')), { rowh: range(0, size).map(z => 'box ' + z), size: 34, st: i === undefined ? {} : mk({ [s]: range(0, 9).map(q => `${i},${q}`) }) })];
    f(2, `Here are ${size} empty boxes, 0 to ${size - 1}.`, W(-1), {});
    keys.forEach((k, n) => { const i = k % size; f(4, `${k} divided by ${size} leaves a rest of ${i}. So: box ${i}.`, W(n, i), { k, i }); if (!boxes[i].includes(k)) { const c = boxes[i].length; boxes[i].push(k); f(6, c ? `Box ${i} already has ${plural(c, 'key')}. That is a collision. ${k} goes next to it.` : `Put ${k} into box ${i}.`, W(n, i, 'hit'), { k, i }); } else f(5, `${k} is already in box ${i}. Nothing to do.`, W(n, i), { k, i }); });
    f(7, 'To find a key later, do the same small sum and look in one box only.', W(), {}); return boxes;
  },
});

V('prefix-sum', 'prefix-sum', 'Running totals answer sum questions', {
  idea: 'Write down the total after every number, like the balance in your bank app. Then every sum is one subtraction.',
  code: `
def range_sum(a, i, j):            ## The sum from place i to place j
    p = [0]                        ## The totals start with 0
    for x in a:                    ## Take each number
        p.append(p[-1] + x)        ## New total = last total + x
    return p[j + 1] - p[i]         ## Total up to j, minus everything before i`,
  input: [ints('a', 'Numbers', [3, 1, 4, 1, 5], { n: [1, 8] }), int('i', 'From place', 1, 0, 7), int('j', 'To place', 3, 0, 7)],
  check: ([a, i, j]) => (j >= a.length || i > j ? `Use places 0 to ${a.length - 1}, and "from" must not be bigger than "to".` : ''),
  run([a, i, j], f) {
    const p = [0]; const pad = () => range(0, a.length + 1).map(k => p[k] ?? ''); f(2, 'Before the first number the total is 0.', [A('a', a), A('p (totals)', pad())], { p: [...p] });
    a.forEach((x, k) => { p.push(p[k] + x); f(4, `${p[k]} + ${x} = ${p[k + 1]}. Write it down.`, [A('a', a, { st: mk({ cur: k }) }), A('p (totals)', pad(), { st: mk({ hit: k + 1, cmp: k }) })], { x, p: [...p] }); });
    const r = p[j + 1] - p[i]; f(5, `Sum from place ${i} to ${j}: ${p[j + 1]} − ${p[i]} = ${r}. No loop needed.`, [A('a', a, { win: [i, j], st: mk({ hit: range(i, j + 1) }) }), A('p (totals)', pad(), { st: mk({ hit: j + 1, cmp: i }), ptr: { [`p[${j + 1}]`]: j + 1, [`p[${i}]`]: i } })], { i, j }); return r;
  },
});

V('kadane', 'kadane', 'Kadane: the best days in a row', {
  idea: 'Carry the sum with you. If the old sum only pulls you down, drop it and start fresh.',
  code: `
def best_sum(a):                          ## The biggest sum of neighbours
    current = best = a[0]                 ## Start with the first number
    for x in a[1:]:                       ## Take the other numbers
        current = max(x, current + x)     ## Start fresh with x, or go on?
        best = max(best, current)         ## Is this the best sum so far?
    return best                           ## The biggest sum`,
  input: [ints('a', 'Numbers', [-2, 4, -1, 3, -6, 5, 1], { min: -99 })],
  run([a], f) {
    let current = a[0], best = a[0], s = 0, bs = 0, be = 0; const W = i => [A('a', a, { win: [s, i], st: mk({ cur: i, hit: range(bs, be + 1) }), ptr: { x: i } })];
    f(2, `Start with ${a[0]}.`, W(0), { current, best });
    for (let i = 1; i < a.length; i++) { const x = a[i], go = current + x, o = current; if (x > go) s = i; current = Math.max(x, go); f(4, x > go ? `${o} + ${x} = ${go}. That is worse than ${x} alone. Start fresh!` : `${o} + ${x} = ${go}. Go on.`, W(i), { x, current, best }); if (current > best) { bs = s; be = i; } const nb = current > best; best = Math.max(best, current); f(5, nb ? `New best: ${best}.` : `The best stays ${best}.`, W(i), { x, current, best }); }
    f(6, `The best sum of neighbours is ${best}.`, [A('a', a, { win: [bs, be], st: mk({ hit: range(bs, be + 1) }) })], { best }); return best;
  },
});

V('pair-sum', 'two-pointers', 'Two fingers find a pair', {
  idea: 'The list is sorted. Too small? Move the left finger. Too big? Move the right finger.',
  code: `
def pair_sum(a, target):           ## a is sorted. Find two numbers that make target
    left, right = 0, len(a) - 1    ## One finger on each end
    while left < right:            ## Until the fingers meet
        s = a[left] + a[right]     ## Add the two numbers
        if s == target:            ## Is it right?
            return [left, right]   ## Yes: give both places
        if s < target:             ## Too small?
            left += 1              ## Then we need a bigger small number
        else:                      ## Too big?
            right -= 1             ## Then we need a smaller big number
    return []                      ## The fingers met: no pair`,
  input: [ints('a', 'Numbers (I sort them for you)', [1, 3, 4, 7, 9, 12], { sort: 1, n: [2, 9] }), int('target', 'Target', 11, 0, 198)],
  run([a, target], f) {
    let left = 0, right = a.length - 1; const W = (x = {}) => [A('a', a, { ptr: { left, right }, st: mk({ ...x, out: [...range(0, left), ...range(right + 1, a.length)] }) })];
    f(2, 'Left finger on the smallest number, right finger on the biggest.', W(), { left, right });
    while (left < right) {
      const s = a[left] + a[right]; f(4, `${a[left]} + ${a[right]} = ${s}. We want ${target}.`, W({ cur: [left, right] }), { left, right, s });
      if (s === target) { f(6, `Found: places ${left} and ${right}.`, W({ hit: [left, right] }), { left, right, s }); return [left, right]; }
      if (s < target) { left++; f(8, `${s} is too small. Move the left finger up.`, W(), { left, right, s }); } else { right--; f(10, `${s} is too big. Move the right finger down.`, W(), { left, right, s }); }
    }
    f(11, 'The fingers met. There is no pair.', W(), { left, right }); return [];
  },
});

V('most-water', 'two-pointers', 'Which two walls hold the most water?', {
  idea: 'The lower wall decides. So move the lower wall; moving the higher one can never help.',
  code: `
def most_water(h):                                     ## h is the height of each wall
    left, right = 0, len(h) - 1                        ## Start with the two outer walls
    best = 0                                           ## The most water so far
    while left < right:                                ## Until the walls meet
        area = (right - left) * min(h[left], h[right]) ## Width times the lower wall
        best = max(best, area)                         ## Remember the best
        if h[left] < h[right]:                         ## Is the left wall lower?
            left += 1                                  ## Then move the left wall
        else:                                          ## If not:
            right -= 1                                 ## Move the right wall
    return best                                        ## The most water`,
  input: [ints('h', 'Wall heights', [1, 8, 6, 2, 5, 4, 8, 3], { n: [2, 9], max: 30 })],
  run([h], f) {
    let left = 0, right = h.length - 1, best = 0; const W = () => [B('h', h, { water: [left, right, Math.min(h[left], h[right])], ptr: { left, right }, st: mk({ cur: [left, right], out: [...range(0, left), ...range(right + 1, h.length)] }) })];
    f(3, 'Start with the two outer walls.', W(), { left, right, best });
    while (left < right) { const area = (right - left) * Math.min(h[left], h[right]); f(5, `Width ${right - left} × lower wall ${Math.min(h[left], h[right])} = ${area}.`, W(), { left, right, best, area }); const nb = area > best; best = Math.max(best, area); f(6, nb ? `New best: ${best}.` : `The best stays ${best}.`, W(), { left, right, best, area }); if (h[left] < h[right]) { left++; f(8, 'The left wall was lower. Move it.', W(), { left, right, best }); } else { right--; f(10, 'The right wall was not higher. Move it.', W(), { left, right, best }); } }
    f(11, `The most water is ${best}.`, W(), { left, right, best }); return best;
  },
});

V('palindrome', 'two-pointers', 'Same forwards and backwards?', {
  idea: 'Compare the first and the last letter, then step inside.',
  code: `
def is_palindrome(s):              ## Is s the same forwards and backwards?
    left, right = 0, len(s) - 1    ## One finger on each end
    while left < right:            ## Until the fingers meet
        if s[left] != s[right]:    ## Are the letters different?
            return False           ## Then the answer is no
        left += 1                  ## Step in from the left
        right -= 1                 ## Step in from the right
    return True                    ## All pairs were the same`,
  input: [word('s', 'Word', 'racecar')],
  run([s], f) {
    let left = 0, right = s.length - 1; const W = (x = {}) => [A('s', s, { ptr: { left, right }, st: mk({ ...x, done: [...range(0, left), ...range(right + 1, s.length)] }) })];
    f(2, 'One finger on the first letter, one on the last.', W(), { left, right });
    while (left < right) { const bad = s[left] !== s[right]; f(4, `"${s[left]}" and "${s[right]}": ${bad ? 'different!' : 'the same.'}`, W({ [bad ? 'bad' : 'cur']: [left, right] }), { left, right }); if (bad) { f(5, 'So it is not a palindrome.', W({ bad: [left, right] }), { left, right }); return false; } left++; right--; f(7, 'Both fingers step inside.', W(), { left, right }); }
    f(8, 'Every pair was the same. It is a palindrome.', [A('s', s, { st: mk({ done: range(0, s.length) }) })], { left, right }); return true;
  },
});

V('fixed-window', 'sliding-window', 'A window of k numbers slides along', {
  idea: 'Do not add everything again. One number comes in, one number goes out.',
  code: `
def best_window(a, k):                 ## The biggest sum of k neighbours
    s = sum(a[:k])                     ## Add the first k numbers
    best = s                           ## That is the best so far
    for i in range(k, len(a)):         ## i is the number that comes in
        s += a[i] - a[i - k]           ## One comes in, one goes out
        best = max(best, s)            ## Remember the best
    return best                        ## The biggest sum`,
  input: [ints('a', 'Numbers', [2, 1, 5, 1, 3, 2, 6], { n: [2, 9] }), int('k', 'Window size k', 3, 1, 9)],
  check: ([a, k]) => (k > a.length ? `k can be 1 to ${a.length}.` : ''),
  run([a, k], f) {
    let s = a.slice(0, k).reduce((x, y) => x + y, 0), best = s, bi = k - 1; const W = (i, x = {}) => [A('a', a, { win: [i - k + 1, i], st: mk(x) })];
    f(2, `The first ${plural(k, 'number')}: sum ${s}.`, W(k - 1, { cur: range(0, k) }), { k, s }); f(3, `The best so far is ${best}.`, W(k - 1), { k, s, best });
    for (let i = k; i < a.length; i++) { s += a[i] - a[i - k]; f(5, `${a[i]} comes in, ${a[i - k]} goes out. The sum is ${s}.`, W(i, { hit: i, bad: i - k }), { k, s, best, i }); if (s > best) bi = i; const nb = s > best; best = Math.max(best, s); f(6, nb ? `New best: ${best}.` : `The best stays ${best}.`, W(i), { k, s, best, i }); }
    f(7, `The best window has the sum ${best}.`, W(bi, { hit: range(bi - k + 1, bi + 1) }), { k, best }); return best;
  },
});

V('no-repeat', 'sliding-window', 'The longest part without a repeated letter', {
  idea: 'The right side walks on. If a letter comes twice, the left side moves up until it is gone.',
  code: `
def longest(s):                                ## The longest part with no letter twice
    seen = set()                               ## The letters inside the window
    left = best = 0                            ## Left side of the window, and the best length
    for right, ch in enumerate(s):             ## The right side takes the next letter
        while ch in seen:                      ## Is this letter already inside?
            seen.remove(s[left])               ## Throw out the letter on the left
            left += 1                          ## Move the left side up
        seen.add(ch)                           ## Now the new letter may come in
        best = max(best, right - left + 1)     ## How long is the window?
    return best                                ## The longest length`,
  input: [word('s', 'Word', 'abcabcbb', { n: [1, 11] })],
  run([s], f) {
    const seen = new Set(); let left = 0, best = 0; const W = (r, x = {}, m) => [A('s', s, { win: [left, r], ptr: r < 0 ? { left } : { left, right: Math.max(r, m ?? r) }, st: mk(x) }), D('seen', [...seen])];
    f(3, 'The window is empty.', W(-1), { left, best });
    [...s].forEach((ch, right) => {
      f(4, `The next letter is "${ch}".`, W(right - 1, { cur: right }, right), { left, best, right, ch });
      while (seen.has(ch)) { const o = s[left]; seen.delete(o); f(6, `"${ch}" is already inside. Throw out "${o}" on the left.`, W(right - 1, { cur: right, bad: left }, right), { left, best, right, ch }); left++; f(7, `Left moves to place ${left}.`, W(right - 1, { cur: right }, right), { left, best, right, ch }); }
      seen.add(ch); f(8, `"${ch}" comes into the window.`, W(right, { hit: right }), { left, best, right, ch }); const len = right - left + 1, nb = len > best; best = Math.max(best, len); f(9, `The window has ${plural(len, 'letter')}. ${nb ? 'New best!' : `The best stays ${best}.`}`, W(right), { left, best, right, ch });
    });
    f(10, `The longest part has ${plural(best, 'letter')}.`, W(s.length - 1), { left, best }); return best;
  },
});
