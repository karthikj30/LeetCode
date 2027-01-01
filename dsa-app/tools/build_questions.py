"""Builds public/data/q/<group>.json from tools/questions/*.txt.
Every solution is run on its examples and on random inputs (compared with a second, slow solution where there is one).
Then the tracer records the steps for the animation.      Usage: python3 tools/build_questions.py [file or number ...]

How a question is written:
=== number | function(names) or class Name | a=kinds r=kind c=compare
T the task            I the idea as a picture from daily life       K what to remember      O time | space
P hints for the picture (see js/auto.js)
code, with easy words after two spaces and #
t arguments => answer (the first one is the example)    a arguments only for the animation
g random arguments     b the slow answer (an expression)     B slow solution (a function called brute)     V def valid(args, got, want)
"""
import ast, glob, json, multiprocessing, os, random, re, sys, itertools, collections, math, heapq, copy, functools, bisect
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = R + '/public/js/'
NS = {}; exec(compile(open(J + 'harness.py').read() + '\n' + open(J + 'trace.py').read(), 'harness', 'exec'), NS); NS['Tracer'].strict = True

def parse(path):
    out = []; q = None; code = None
    for n, l in enumerate(open(path), 1):
        l = l.rstrip('\n')
        if l.startswith('=== '):
            p = [x.strip() for x in l[4:].split('|')]; o = dict(x.split('=') for x in (p[2].split() if len(p) > 2 else []))
            q = dict(n=int(p[0]), sig=p[1], a=o.get('a'), r=o.get('r', ''), c=o.get('c', ''), T='', I='', K='', O='', P='', code=[], t=[], an=None, g=None, b=None, B=[], V=[], at=f'{path}:{n}'); out.append(q); code = q['code']; continue
        if q is None: continue
        m = re.match(r'([TIKOPtagbBV]) (.*)', l)
        if m and not l.startswith(' '):
            k, v = m.groups()
            if k == 't': q['t'].append(v)
            elif k == 'a': q['an'] = v
            elif k in 'gb': q[k] = v
            elif k in 'BV': code = q[k]; code.append(v)
            else: q[k] = (q[k] + ' ' + v).strip()
            continue
        if l.strip() or code: code.append(l)
    return out

RND = random.Random(7); ri = RND.randint
def L(lo, hi, a, b): return [ri(a, b) for _ in range(ri(lo, hi))]
def U(lo, hi, a, b): n = ri(lo, hi); return RND.sample(range(a, b + 1), min(n, b - a + 1))
def W(lo, hi, al='abc'): return ''.join(RND.choice(al) for _ in range(ri(lo, hi)))
def G(r, c, v): r, c = ri(1, r), ri(1, c); return [[RND.choice(v) for _ in range(c)] for _ in range(r)]
def TR(n, a=0, b=9, uniq=False, empty=True):
    k = ri(0 if empty else 1, n)
    if not k: return []
    vals = RND.sample(range(a, b + 1), k) if uniq else [ri(a, b) for _ in range(k)]; T = NS['TreeNode']; root = T(vals[0]); free = [(root, 'left'), (root, 'right')]
    for v in vals[1:]: p, s = free.pop(ri(0, len(free) - 1)); c = T(v); setattr(p, s, c); free += [(c, 'left'), (c, 'right')]
    return NS['_out']('tree', root)
def BST(n, a=0, b=20, empty=False):
    k = ri(0 if empty else 1, n); T = NS['TreeNode']; root = None
    for v in RND.sample(range(a, b + 1), k):
        if not root: root = T(v); continue
        c = root
        while True:
            s = 'left' if v < c.val else 'right'
            if getattr(c, s) is None: setattr(c, s, T(v)); break
            c = getattr(c, s)
    return NS['_out']('tree', root) if root else []
def nodes(a): return [x for x in a if x is not None]
HELP = dict(R=RND, ri=ri, L=L, U=U, W=W, G=G, TR=TR, BST=BST, nodes=nodes, tree=NS['_tree'], out=NS['_out'], it=itertools, itertools=itertools, collections=collections, math=math, heapq=heapq, copy=copy, functools=functools, bisect=bisect, re=re, **{'pick': RND.choice, 'inf': float('inf')})

def split(lines):
    """Takes the easy words out of the code."""
    c, notes = [], {}
    while lines and not lines[-1].strip(): lines = lines[:-1]
    for i, l in enumerate(lines, 1):
        m = re.match(r'(.*?)  +# ?(.*)$', l)
        if m: c.append(m[1].rstrip()); notes[i] = m[2].strip()
        else: c.append(l.rstrip())
    return '\n'.join(c), notes

def build(q):
    RND.seed(q['n']); where = f"{q['n']} ({q['at'].split('/')[-1]})"
    try:
        sol, notes = split(q['code']); cls = q['sig'].startswith('class '); fn = q['sig'].split()[1] if cls else q['sig'].split('(')[0]; names = [] if cls else [x.split('=')[0].strip() for x in q['sig'].split('(')[1].rstrip(')').split(',') if x.strip()]
        kinds = (q['a'] or '').split(',') if q['a'] else None; ret = 'class' if cls else q['r']; check = '\n'.join(q['V']) or None
        spec = dict(fn=fn, args=kinds, ret=ret, cmp='py' if check else q['c'], check=check, trie=next((x.split(':')[1] for x in q['P'].split() if x.startswith('trie:')), None)); ev = lambda s: eval(s, dict(HELP))
        def run(tests):
            r = json.loads(NS['run_tests'](sol, json.dumps(dict(spec, tests=tests))))
            if 'tests' not in r: raise RuntimeError(r)
            return r['tests']
        def answer(args):
            g = {k: NS[k] for k in ('ListNode', 'TreeNode', 'Node')} | {'__name__': 'x'}; exec(compile(sol, 'sol', 'exec'), g); a = copy.deepcopy(args)
            if cls: o = g[fn](*(NS['build_args'](kinds, a[1][0]) if kinds else a[1][0])); return [None] + [getattr(o, f)(*v) for f, v in zip(a[0][1:], a[1][1:])]
            a = NS['build_args'](kinds or [''] * len(a), a); first = a[0] if a else None; x = g[fn](*a)
            return NS['_out'](kinds[0] if kinds else '', first) if ret == 'arg0' else NS['_out'](ret, x)
        tests, known = [], 0
        for t in q['t']:
            a, _, w = t.partition('=>'); args = list(ev(f'({a},)')); got = json.loads(json.dumps(answer(args)))
            if w.strip():
                known += 1; want = json.loads(json.dumps(ev(w)))
                if not NS['_same'](spec['cmp'], got, want, args, check): raise RuntimeError(f'{args} gives {got}, should be {want}')
            else: want = got
            tests.append([args, want])
        nr = 0
        if q['g']:
            bg = dict(HELP); brute = None
            if q['B']: exec('\n'.join(q['B']), bg); brute = bg['brute']
            elif q['b']: brute = eval(f"lambda {', '.join(names) or '*a'}: {q['b']}", bg)
            extra = []
            for i in range(120 if brute else 12):
                args = eval(q['g'], bg); args = json.loads(json.dumps(list(args) if isinstance(args, tuple) else [args])); got = json.loads(json.dumps(answer(args)))
                if brute:
                    want = json.loads(json.dumps(brute(*copy.deepcopy(args)))); nr += 1
                    if not NS['_same'](spec['cmp'], got, want, args, check): raise RuntimeError(f'random {args} gives {got}, slow solution {want}')
                if len(json.dumps(args)) < 260 and [args, got] not in tests + extra: extra.append([args, got])
            tests += extra[: max(0, 6 - len(tests))]
        for t in run(tests):
            if not t.get('ok'): raise RuntimeError(t)
        start = (f"def {q['sig']}:\n    # write your code here\n    pass\n" if not cls else re.sub(r'(?m)^( {4}def .*:)\n(?:(?! {4}def ).*\n?)*', r'\1\n        # write your code here\n        pass\n\n', sol + '\n').rstrip() + '\n')
        r = json.loads(NS['run_tests'](start, json.dumps(dict(spec, tests=tests))))
        if all(t.get('ok') for t in r['tests']): raise RuntimeError('the empty start already passes')
        an = list(ev(f"({q['an']},)")) if q['an'] else tests[0][0]
        tr = NS['trace'](sol, notes, spec, an); want = json.loads(json.dumps(tr['ans']))
        if not q['an'] and not NS['_same'](spec['cmp'], want, tests[0][1], an, check): raise RuntimeError(f"traced run gives {want}")
        for args, _ in tests: NS['trace'](sol, notes, spec, args)      # every note must work for other inputs too
        for s in tr['steps']:
            if re.search(r'[{}]', re.sub(r'"[^"]*"|\{…\}', '', s['s'])) and not re.search(r': |, |\{\}|\{[\w"(−-]', s['s']): raise RuntimeError('note: ' + s['s'])
        for k in 'TIKO':
            if not q[k] and not (k == 'K'): raise RuntimeError('no ' + k)
        o = dict(n=q['n'], fn=fn, names=names, args=kinds, ret=ret, cmp=spec['cmp'], tests=tests, task=q['T'], idea=q['I'], key=q['K'], O=[x.strip() for x in q['O'].split('|')], pic=q['P'], start=start, sol=sol, notes=notes, ex=an, steps=tr['steps'], meta=tr['meta'])
        if check: o['check'] = check
        if tr['cut']: o['cut'] = 1
        return q['n'], None, known, nr, len(tr['steps']), tr['cut'], q['at'].split('/')[-1].split(':')[0][:-4], o
    except BaseException as e:
        import traceback; return q['n'], f'{where}: {type(e).__name__}: {str(e)[:420]}' + ('' if isinstance(e, RuntimeError) else ' @' + traceback.format_exc().split('\n')[-4].strip()), 0, 0, 0, 0, '', None

if __name__ == '__main__':
    os.makedirs(R + '/public/data/q', exist_ok=True); pick = sys.argv[1:]; Q = []
    for f in sorted(glob.glob(R + '/tools/questions/*.txt')):
        for q in parse(f):
            if not pick or str(q['n']) in pick or os.path.basename(f)[:-4] in pick: Q.append(q)
    dup = [n for n, c in collections.Counter(q['n'] for q in Q).items() if c > 1]
    with multiprocessing.Pool(4) as p: X = p.map(build, Q, chunksize=2)
    bad = [x for x in X if x[1]]; good = [x for x in X if not x[1]]
    # One file for each group of questions, and a list that says in which file a question is.
    packs = {}; where = {}
    for x in good: packs.setdefault(x[6], {})[str(x[0])] = x[7]
    for name, new in packs.items():
        f = f'{R}/public/data/q/{name}.json'; all_ = dict(json.load(open(f)), **new) if pick and os.path.exists(f) else new
        json.dump(all_, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    for f in sorted(glob.glob(R + '/public/data/q/*.json')): where.update({n: os.path.basename(f)[:-5] for n in json.load(open(f))})
    json.dump(where, open(R + '/public/data/qindex.json', 'w'), separators=(',', ':'))
    print(f"{len(good)} questions built, {len(bad)} with a problem; {sum(x[2] for x in good)} known answers and {sum(x[3] for x in good)} random runs checked; steps: {sum(x[4] for x in good)}, longest {sorted(((x[4], x[0]) for x in good), reverse=True)[:6]}; {sum(os.path.getsize(f) for f in glob.glob(R + '/public/data/q/*.json')) // 1024} KB", 'twice: ' + str(dup) if dup else '')
    nog = [q['n'] for q in Q if not (q['b'] or q['B'])]; print('without a second solution:', nog)
    for x in bad: print('✗', x[1])
    sys.exit(bool(bad))
