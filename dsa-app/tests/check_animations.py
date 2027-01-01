"""Runs the Python code that every animation shows, line by line, and compares it with the animation:
same order of lines, same values of the variables, same answer.   Usage: python3 tests/check_animations.py [cases]"""
import collections, heapq, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))

class ListNode:
    def __init__(self, val=0, next=None): self.val, self.next = val, next
class Node:
    def __init__(self, val, left=None, right=None): self.val, self.left, self.right, self.h = val, left, right, 1
AVL = '''
def height(n): return n.h if n else 0
def update(n): n.h = 1 + max(height(n.left), height(n.right))
def rotate_right(y):
    x = y.left; y.left = x.right; x.right = y; update(y); update(x); return x
def rotate_left(x):
    y = x.right; x.right = y.left; y.left = x; update(x); update(y); return y
'''
def make(a, pos=-1):
    N = [ListNode(v) for v in a]
    for p, q in zip(N, N[1:]): p.next = q
    if pos >= 0: N[-1].next = N[pos]
    return N[0] if N else None
def tolist(h):
    o = []
    while h: o.append(h.val); h = h.next
    return o
def full(a):
    N = [Node(v) for v in a]
    for i, n in enumerate(N):
        if 2 * i + 1 < len(N): n.left = N[2 * i + 1]
        if 2 * i + 2 < len(N): n.right = N[2 * i + 2]
    return N[0]
def bst(a):
    r = None
    for v in a:
        if r is None: r = Node(v); continue
        n = r
        while n.val != v:
            s = 'left' if v < n.val else 'right'
            if getattr(n, s) is None: setattr(n, s, Node(v))
            n = getattr(n, s)
    return r
def inorder(n): return inorder(n.left) + [n.val] + inorder(n.right) if n else []
def shape(n): return [n.val] + shape(n.left) + shape(n.right) if n else [None]
def adj(E, d=0, w=0):
    n = max(max(e[0], e[1]) for e in E) + 1; g = {i: [] for i in range(n)}
    for e in E:
        g[e[0]].append((e[1], e[2]) if w else e[1])
        if not d: g[e[1]].append((e[0], e[2]) if w else e[0])
    return {k: sorted(v) for k, v in g.items()}
def norm(v, depth=0):
    if isinstance(v, float) and v == float('inf'): return 'INF'
    if isinstance(v, (ListNode, Node)): return v.val
    if isinstance(v, dict): return {str(k).lower() if isinstance(k, bool) else str(k): norm(x) for k, x in v.items()}
    if isinstance(v, (list, tuple, collections.deque)): return [norm(x) for x in v]
    return v if isinstance(v, (int, str, type(None))) else repr(v)

def check(t):
    g = dict(deque=collections.deque, heappush=heapq.heappush, heappop=heapq.heappop, INF=float('inf'), ListNode=ListNode, Node=Node)
    if t['py'] == 'avl': exec(AVL, g)
    exec(compile(t['code'], 'shown', 'exec'), g)
    main = next(l.split('(')[0][4:] for l in t['code'].split('\n') if l.startswith('def ')); f = g[main]
    a = json.loads(json.dumps(t['args'])); k = t['py']; n = lambda E: max(max(e[0], e[1]) for e in E) + 1
    post = lambda r: r
    if k == 'll': call = lambda: f(make(a[0]), *a[1:]); post = (lambda r: r.val) if t['ret'] else tolist
    elif k == 'cycle': call = lambda: f(make(a[0], a[1]))
    elif k == 'tree':
        if main == 'visit':
            o = []; call = lambda: (f(full(a[0]), o), o)[1]
        else: call = lambda: f(full(a[0]))
    elif k == 'bst': r0 = bst(a[0]); call = lambda: f(r0, a[1])
    elif k in ('bstbuild', 'avl'):
        def call():
            r = None
            for x in a[0]: r = f(r, x)
            return r
        post = inorder if k == 'bstbuild' else shape
    elif k == 'heap':
        h = []
        for x in a[0]: heapq.heappush(h, x)
        call = lambda: f(h)
    elif k in ('graph', 'dgraph', 'wgraph'): gr = adj(a[0], k == 'dgraph', k == 'wgraph'); call = lambda: f(gr, *a[1:])
    elif k == 'pairs': call = lambda: f(n(a[0]), a[0])
    elif k == 'mst': call = lambda: f(n(a[0]), [(c, x, y) for x, y, c in a[0]])
    elif k == 'bf': call = lambda: f(n(a[0]), a[0], a[1])
    elif k == 'trie':
        root = {}
        for w in a[0]:
            q = root
            for ch in w: q = q.setdefault(ch, {})
            q['*'] = True
        call = lambda: f(root, a[1])
    else: call = lambda: f(*a)
    log = []; last = {}
    want = {x for _, v in t['frames'] for x in v}
    def snap(fr): return {x: norm(v) for x, v in fr.f_locals.items() if x in want}
    def tr(fr, ev, arg):
        if fr.f_code.co_filename != 'shown' or fr.f_code.co_name.startswith('<'): return None
        if ev in ('line', 'return'):
            s = snap(fr)
            if id(fr) in last: log.append((last[id(fr)], s))
            if ev == 'line': last[id(fr)] = fr.f_lineno; log.append((fr.f_lineno, s))
            else: last.pop(id(fr), None)
        return tr
    sys.settrace(tr)
    try: r = call()
    finally: sys.settrace(None)
    r = norm(post(r))
    if r != t['result']: return f"{t['id']} ANSWER {t['args']} python {r} app {t['result']}"
    p = 0
    for i, (line, v) in enumerate(t['frames']):
        if not line: continue
        q = p
        while q < len(log) and not (log[q][0] == line and all(x in log[q][1] and log[q][1][x] == y for x, y in v.items())): q += 1
        if q == len(log): return f"{t['id']} STEP {i} line {line} {v} args {t['args']} note {t['notes'][i][0]!r}; python near: {[z for z in log[p:] if z[0] == line][:2]}"
        p = q
    if any(not x[0] for x in t['notes']): return t['id'] + ' empty note'
    return None
def part(T): return [check(t) for t in T]
if __name__ == '__main__':
    T = json.loads(subprocess.run(['node', HERE + '/dump.mjs', sys.argv[1] if len(sys.argv) > 1 else '20'], capture_output=True, text=True, check=True).stdout)
    K = max(1, (os.cpu_count() or 2) - 1)
    with ProcessPoolExecutor(K) as ex: bad = [x for R in ex.map(part, [T[i::K] for i in range(K)]) for x in R if x]
    seen = {}
    for x in bad: seen.setdefault(x.split()[0], x)
    print(len(T), 'runs of', len({t['id'] for t in T}), 'animations,', sum(len(t['frames']) for t in T), 'steps compared, problems:', len(bad))
    for x in seen.values(): print(' -', x[:600])
    sys.exit(bool(bad))
