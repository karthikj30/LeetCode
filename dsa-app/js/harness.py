# Runs a person's code and checks it with tests. Used inside the browser.
import ast, collections, contextlib, copy, io, json, math, sys, traceback

class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

class Node:
    def __init__(self, val=0, neighbors=None):
        self.val, self.neighbors = val, neighbors if neighbors is not None else []

def _ll(a, pos=-1):
    n = [ListNode(v) for v in a]
    for p, q in zip(n, n[1:]):
        p.next = q
    if pos >= 0 and n:
        n[-1].next = n[pos]
    return n[0] if n else None

def _tree(a):
    if not a:
        return None
    root = TreeNode(a[0]); line = collections.deque([root]); i = 1
    while line and i < len(a):
        n = line.popleft()
        for side in ("left", "right"):
            if i < len(a):
                if a[i] is not None:
                    c = TreeNode(a[i]); setattr(n, side, c); line.append(c)
                i += 1
    return root

def _graph(a):
    n = [Node(i + 1) for i in range(len(a))]
    for i, L in enumerate(a):
        n[i].neighbors = [n[j - 1] for j in L]
    return n[0] if n else None

def _out(kind, v):
    if kind == "ll":
        o = []; seen = set()
        while v is not None:
            if id(v) in seen:
                return o + ["... in a circle"]
            seen.add(id(v)); o.append(v.val); v = v.next
        return o
    if kind == "tree":
        o = []; line = collections.deque([v])
        while line:
            n = line.popleft()
            if n is None:
                o.append(None); continue
            o.append(n.val); line.append(n.left); line.append(n.right)
        while o and o[-1] is None:
            o.pop()
        return o
    if kind == "graph":
        if v is None:
            return []
        seen = {v.val: v}; line = collections.deque([v])
        while line:
            for m in line.popleft().neighbors:
                if m.val not in seen:
                    seen[m.val] = m; line.append(m)
        return [[m.val for m in seen[k].neighbors] for k in sorted(seen)]
    return v

def _same(mode, a, b):
    try:
        if mode == "float":
            return isinstance(a, (int, float)) and math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-6)
        if mode == "sorted":
            return isinstance(a, (list, tuple, set)) and sorted(a) == sorted(b)
        if mode == "groups":
            return isinstance(a, (list, tuple)) and sorted(sorted(x) for x in a) == sorted(sorted(x) for x in b)
    except Exception:
        return False
    if isinstance(a, tuple):
        a = list(a)
    if isinstance(b, bool) or isinstance(a, bool):
        return type(a) is type(b) and a == b
    return a == b

def _short(v):
    s = repr(v)
    return s if len(s) < 300 else s[:300] + " ..."

def _error(e):
    line = None
    if isinstance(e, SyntaxError) and e.filename == "your code":
        line = e.lineno
    for f in traceback.extract_tb(e.__traceback__):
        if f.filename == "your code":
            line = f.lineno
    return {"error": f"{type(e).__name__}: {e.msg if isinstance(e, SyntaxError) else e}", "line": line}

class _Limited(io.StringIO):
    def write(self, s):
        if self.tell() > 20000:
            raise RuntimeError("Too much output. Is there a loop that never stops?")
        return super().write(s)

def run_free(code):
    out = _Limited(); r = {}
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            exec(compile(code, "your code", "exec"), {"__name__": "__main__"})
        except SystemExit:
            pass
        except BaseException as e:
            r = _error(e)
    r["out"] = out.getvalue()
    return json.dumps(r)

def run_tests(code, spec):
    s = json.loads(spec); out = _Limited(); g = {"__name__": "__main__", "ListNode": ListNode, "TreeNode": TreeNode, "Node": Node}; res = []
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            exec(compile(code, "your code", "exec"), g)
        except BaseException as e:
            r = _error(e); r["out"] = out.getvalue(); return json.dumps(r)
        if s["fn"] not in g:
            return json.dumps({"error": f"Your code needs the name {s['fn']}. Do not change it.", "line": None, "out": out.getvalue()})
        for args, want in s["tests"]:
            t = {"args": [_short(a) for a in args], "want": _short(want)}
            a = copy.deepcopy(args); kinds = s.get("args") or [""] * len(a)
            try:
                if s["ret"] == "class":
                    ops, vals = a; obj = g[s["fn"]](*vals[0]); got = [None] + [getattr(obj, o)(*v) for o, v in zip(ops[1:], vals[1:])]
                else:
                    if kinds == ["cycle"]:
                        a = [_ll(*a)]
                    else:
                        a = [{"ll": _ll, "tree": _tree, "graph": _graph}.get(k, lambda x: x)(x) for k, x in zip(kinds, a)]
                    orig = a[0] if a else None
                    got = g[s["fn"]](*a)
                    if s["ret"] == "arg0":
                        got = orig
                    elif s["ret"] == "graph" and got is not None and got is orig:
                        got = "the same node, not a copy"
                    else:
                        got = _out(s["ret"], got)
                t["got"] = _short(got); t["ok"] = _same(s["cmp"], got, want)
            except BaseException as e:
                t.update(_error(e)); t["ok"] = False
            res.append(t)
    return json.dumps({"tests": res, "out": out.getvalue()})
