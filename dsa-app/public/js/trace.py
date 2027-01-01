# Runs a solution line by line and writes down every step: which line, what changed, and one easy sentence.
# Used by tools/build_questions.py and, in the browser, for "Try your own numbers". Needs harness.py before it.
import ast, collections, copy, json, sys, types

LIMIT = 260          # more steps than this are not kept
_SAFE = {"len": len, "min": min, "max": max, "abs": abs, "ord": ord, "sum": sum, "int": int, "str": str, "bin": bin, "chr": chr, "sorted": sorted, "set": set, "divmod": divmod, "range": range, "list": list, "tuple": tuple, "round": round, "any": any, "all": all}
_METHODS = {"isalnum", "isdigit", "isalpha", "isupper", "islower", "lower", "upper", "get", "startswith", "endswith", "join", "count", "bit_count", "index", "strip", "split", "keys", "values"}
_OPS = {ast.Lt: "smaller than", ast.Gt: "bigger than", ast.LtE: "at most", ast.GtE: "at least", ast.Eq: "the same as", ast.NotEq: "different from", ast.In: "in", ast.NotIn: "not in", ast.Is: "the same as", ast.IsNot: "different from"}

def _isnode(v): return hasattr(v, "val") and (hasattr(v, "next") or hasattr(v, "left") or hasattr(v, "neighbors"))

def words(v, short=46):
    """A value the way the app writes it."""
    if v is None: return "None"
    if isinstance(v, bool): return "True" if v else "False"
    if isinstance(v, float):
        if v == float("inf"): return "∞"
        if v == float("-inf"): return "−∞"
        return str(round(v, 4)).rstrip("0").rstrip(".") if abs(v) < 1e9 else str(v)
    if isinstance(v, str): s = v.replace("0b", "") if v[:2] == "0b" or v[:3] == "-0b" else f'"{v}"'
    elif _isnode(v): s = str(v.val)
    elif isinstance(v, collections.deque): s = "[" + ", ".join(words(x) for x in v) + "]"
    elif isinstance(v, list): s = "[" + ", ".join(words(x) for x in v) + "]"
    elif isinstance(v, tuple): s = "(" + ", ".join(words(x) for x in v) + ("," if len(v) == 1 else "") + ")"
    elif isinstance(v, dict): s = "{…}" if any(isinstance(x, dict) for x in v.values()) else "{" + ", ".join(f"{words(a)}: {words(b)}" for a, b in v.items()) + "}"
    elif isinstance(v, (set, frozenset)): s = "{" + ", ".join(sorted(words(x) for x in v)) + "}"
    else: s = "…" if str(v)[:1] == "<" else str(v)
    return s if len(s) <= short else s[:short - 1] + "…"

def words_of(f): return ast.unparse(f).replace("self.", "")

def _ok(n):
    for x in ast.walk(n):
        if isinstance(x, (ast.Lambda, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp, ast.Await, ast.Yield, ast.NamedExpr)): return False
        if isinstance(x, ast.Call) and not (isinstance(x.func, ast.Name) and x.func.id in _SAFE or isinstance(x.func, ast.Attribute) and x.func.attr in _METHODS): return False
    return True

class Tracer:
    strict = False
    def __init__(self, code, notes):
        self.src = code; self.notes = notes; self.tree = ast.parse(code); self.lines = code.split("\n"); self.at = {}; self.subs = {}; self.meta = {"idx": {}, "grid": {}, "stack": [], "queue": [], "heap": [], "iter": {}}
        self.steps = []; self.cut = False; self.ids = {}; self.keep = []; self.frames = []; self.pend = None; self.loop = {}; self.last = {}; self.lastN = None; self.defs = {}
        for n in ast.walk(self.tree):
            if isinstance(n, ast.stmt): self.at.setdefault(n.lineno, n)
            if isinstance(n, (ast.FunctionDef, ast.ClassDef)): self.defs[n.name] = n
        self._static()

    # ---- what the code itself tells us
    def _name(self, n):
        if isinstance(n, ast.Name): return n.id
        if isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name) and n.value.id == "self": return n.attr
        return None
    def _ix(self, n):
        if isinstance(n, ast.Name): return n.id
        if isinstance(n, ast.BinOp) and isinstance(n.left, ast.Name) and isinstance(n.right, ast.Constant): return n.left.id
        return None
    def _static(self):
        m = self.meta; app = set(); pop = set()
        for st in ast.walk(self.tree):
            if not isinstance(st, ast.stmt): continue
            head = [st.test] if isinstance(st, (ast.If, ast.While)) else [st.iter, st.target] if isinstance(st, ast.For) else [] if isinstance(st, (ast.FunctionDef, ast.ClassDef, ast.With, ast.Try)) else [st]
            for h in head:
                inner = set()
                for n in ast.walk(h):
                    if isinstance(n, ast.Subscript) and not isinstance(n.slice, ast.Slice):
                        if id(n) in inner: continue
                        b = self._name(n.value)
                        if b:
                            self.subs.setdefault(st.lineno, []).append((b, [n.slice], isinstance(n.ctx, ast.Store)))
                            i = self._ix(n.slice)
                            if i: m["idx"].setdefault(b, [])
                            if i and i not in m["idx"][b]: m["idx"][b].append(i)
                        elif isinstance(n.value, ast.Subscript) and not isinstance(n.value.slice, ast.Slice) and self._name(n.value.value):
                            b = self._name(n.value.value); inner.add(id(n.value)); self.subs.setdefault(st.lineno, []).append((b, [n.value.slice, n.slice], isinstance(n.ctx, ast.Store)))
                            r, c = self._ix(n.value.slice), self._ix(n.slice)
                            if b not in m["grid"] or not all(m["grid"][b]): m["grid"][b] = [r, c]
                    if isinstance(n, ast.Call):
                        f = n.func
                        if isinstance(f, ast.Attribute):
                            b = self._name(f.value)
                            if b and f.attr in ("append", "appendleft"): app.add(b)
                            if b and f.attr == "pop" and not n.args: pop.add(b)
                            if b and f.attr == "popleft" and b not in m["queue"]: m["queue"].append(b)
                            if f.attr in ("heappush", "heappop", "heapify", "heappushpop", "heapreplace") and n.args and self._name(n.args[0]): m["heap"].append(self._name(n.args[0]))
                        elif isinstance(f, ast.Name) and f.id in ("heappush", "heappop", "heapify", "heappushpop", "heapreplace") and n.args and self._name(n.args[0]): m["heap"].append(self._name(n.args[0]))
            if isinstance(st, ast.For):
                it = st.iter; L = []
                if self._name(it): L = [self._name(it)]
                elif isinstance(it, ast.Call) and isinstance(it.func, ast.Name) and it.func.id in ("enumerate", "zip"): L = [self._name(a) for a in it.args if self._name(a)]
                if L: m["iter"][st.lineno] = L
        m["heap"] = sorted(set(m["heap"])); m["stack"] = sorted((app & pop) - set(m["heap"]) - set(m["queue"]))

    # ---- values
    def _ev(self, n, fr):
        if not _ok(n): raise ValueError
        return eval(ast.unparse(n), {**_SAFE, **{k: v for k, v in fr.f_globals.items() if not k.startswith("__")}, "__builtins__": {}}, dict(fr.f_locals))
    def _say(self, n, fr):
        """An expression with its value: nums[i] (5)."""
        s = ast.unparse(n).replace("self.", "").replace("'", '"')
        if isinstance(n, ast.Constant): return words(n.value)
        try: v = self._ev(n, fr)
        except Exception: return s
        if isinstance(v, (list, dict, set, frozenset, collections.deque)) and not isinstance(n, ast.BinOp): return s
        w = words(v, 24)
        return w if w == s else f"{s} ({w})"
    def _cond(self, n, fr):
        if isinstance(n, ast.BoolOp): return (" and " if isinstance(n.op, ast.And) else " or ").join(self._cond(x, fr) for x in n.values)
        if isinstance(n, ast.Compare):
            if len(n.ops) == 1:
                o, r = n.ops[0], n.comparators[0]
                if isinstance(r, ast.Constant) and r.value is None:
                    return f"{ast.unparse(n.left).replace('self.', '')} " + ("None" if isinstance(o, (ast.Is, ast.Eq)) else "not None")
                return f"{self._say(n.left, fr)} {_OPS[type(o)]} {self._say(r, fr)}"
            p = [self._say(n.left, fr)]
            for o, r in zip(n.ops, n.comparators): p.append({"smaller than": "<", "at most": "≤", "bigger than": ">", "at least": "≥", "the same as": "="}.get(_OPS[type(o)], _OPS[type(o)])); p.append(self._say(r, fr))
            return " ".join(p)
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.Not):
            x = n.operand
            try: v = self._ev(x, fr)
            except Exception: v = 0
            s = ast.unparse(x).replace("self.", "").replace("'", '"')
            if isinstance(v, (list, dict, set, str, collections.deque)): return f"{s} empty"
            if v is None or _isnode(v): return f"{s} None"
            return "it not true that " + self._cond(x, fr)
        if isinstance(n, (ast.Name, ast.Attribute, ast.Subscript)):
            s = ast.unparse(n).replace("self.", "")
            try: v = self._ev(n, fr)
            except Exception: return s + " true"
            if v is None or _isnode(v): return f"there a box or node in {s}"
            if isinstance(v, (list, dict, set, str, collections.deque)): return f"there something in {s}"
            if isinstance(v, bool): return f"{s} True"
            return f"{s} ({words(v)}) not 0"
        return ast.unparse(n).replace("self.", "").replace("'", '"') + " true"
    def _fill(self, note, fr, extra=None):
        out = ""; i = 0
        while i < len(note):
            if note[i] == "{":
                j = note.index("}", i); e = note[i + 1:j]; i = j + 1
                loc = dict(fr.f_locals); g = {**fr.f_globals, **_SAFE}
                if "self" in loc: g.update(loc["self"].__dict__)
                if extra: loc.update(extra)
                try: out += words(eval(e, g, loc))
                except Exception as x:
                    if self.strict: raise RuntimeError(f"bad note {{{e}}} in: {note} -> {x!r}")
                    out += "?"
            else: out += note[i]; i += 1
        return out

    # ---- pictures
    def _nid(self, v):
        if id(v) not in self.ids: self.ids[id(v)] = len(self.keep); self.keep.append(v); self._walk(v)
        return self.ids[id(v)]
    def _walk(self, v):
        line = [v]
        while line:
            n = line.pop(0)
            for a in ("next", "left", "right", "random"):
                x = getattr(n, a, None)
                if x is not None and _isnode(x) and id(x) not in self.ids: self.ids[id(x)] = len(self.keep); self.keep.append(x); line.append(x)
            for x in getattr(n, "neighbors", None) or []:
                if id(x) not in self.ids: self.ids[id(x)] = len(self.keep); self.keep.append(x); line.append(x)
    def _nodes(self):
        o = []; k = 0
        while k < len(self.keep):
            n = self.keep[k]; k += 1; g = lambda a: (self._nid(getattr(n, a)) if getattr(n, a, None) is not None and _isnode(getattr(n, a)) else None)
            if hasattr(n, "neighbors"): o.append([self._j(n.val), [self._nid(x) for x in n.neighbors]])
            elif hasattr(n, "left"): o.append([self._j(n.val), g("left"), g("right")])
            else: o.append([self._j(n.val), g("next")] + ([g("random")] if hasattr(n, "random") else []))
        return o
    def _j(self, v):
        if v is None or isinstance(v, (bool, str)): return v
        if isinstance(v, int): return v if abs(v) < 2 ** 53 else str(v)
        if isinstance(v, float): return v if v == v and abs(v) != float("inf") else {"$i": 1 if v > 0 else -1}
        if _isnode(v): return {"$n": self._nid(v)}
        if isinstance(v, collections.deque): return {"$q": [self._j(x) for x in v]}
        if isinstance(v, (list, tuple)): return [self._j(x) for x in v]
        if isinstance(v, dict): return {"$d": [[self._j(a), self._j(b)] for a, b in v.items()]}
        if isinstance(v, (set, frozenset)): return {"$s": sorted((self._j(x) for x in v), key=lambda x: (str(type(x)), x if isinstance(x, (int, float, str)) and not isinstance(x, bool) else json.dumps(x)))}
        raise TypeError
    trie = None
    def _way(self, v, root, way=""):
        """The letters on the way from the root of a tree of dictionaries to the dictionary v."""
        if v is root: return way or "/"
        for k, x in root.items():
            if isinstance(x, dict):
                r = self._way(v, x, f"{way}/{k}")
                if r: return r
    def _vars(self, fr):
        o = {}; root = None
        for f in self.frames[: self.frames.index(fr) + 1] if fr in self.frames else [fr]:
            loc = dict(f.f_locals)
            if "self" in loc: loc.update(loc.pop("self").__dict__)
            if self.trie: root = loc.get(self.trie, root)
            for k, v in loc.items():
                if isinstance(root, dict) and v is not root:
                    w = self._way(v, root) if isinstance(v, dict) else [self._way(x, root) for x in v] if isinstance(v, list) and v and all(isinstance(x, dict) for x in v) else None
                    if w and w != [None]: o[k] = {"$p": w}; continue
                elif self.trie and k != self.trie and isinstance(root, dict) and v is root: o[k] = {"$p": "/"}; continue
                if k.startswith("_") or callable(v) or isinstance(v, types.ModuleType): continue
                try: o[k] = self._j(v)
                except TypeError: pass
        return o

    # ---- steps
    def _emit(self, line, text, fr, **more):
        if len(self.steps) >= LIMIT: self.cut = True; return
        v = self._vars(fr); s = {"l": line, "s": text}
        ch = {k: x for k, x in v.items() if k not in self.last or self.last[k] != x}; gone = [k for k in self.last if k not in v]
        if ch: s["v"] = copy.deepcopy(ch)
        if gone: s["x"] = gone
        self.last = copy.deepcopy(v)
        if self.keep:
            n = self._nodes()
            if n != self.lastN: s["n"] = copy.deepcopy(n); self.lastN = copy.deepcopy(n)
        if len(self.frames) > 1 or self.nest:
            c = [self._callname(f) for f in self.frames]
            if c != self.lastc: s["c"] = c; self.lastc = c
        for k, x in more.items():
            if x: s[k] = x
        self.steps.append(s)
    nest = False; lastc = None
    def _callname(self, f):
        c = f.f_code; a = [words(self.args0[id(f)].get(k), 14) for k in c.co_varnames[:c.co_argcount] if k != "self"]
        return f"{c.co_name}({', '.join(a)})"
    def _finish(self, nxt, how, ret=None):
        """The line in self.pend is done. nxt: the next line in the same frame, or None."""
        p = self.pend; self.pend = None
        if not p: return
        fr, line, pre, hl = p["fr"], p["line"], p["pre"], p["hl"]; st = self.at.get(line); note = self.notes.get(line, "")
        if st is None or isinstance(st, (ast.FunctionDef, ast.ClassDef, ast.Nonlocal, ast.Global, ast.Import, ast.ImportFrom, ast.Pass)): return
        if isinstance(st, ast.Expr) and isinstance(st.value, ast.Constant): return
        text = ""; more = {"h": hl, "w": p["wr"]}
        if isinstance(st, (ast.If, ast.While)):
            inside = nxt is not None and st.body[0].lineno <= nxt <= st.body[-1].end_lineno and nxt != line
            if how == "call": inside = None
            base = self._fill(note, fr) if note else f"Is {pre}?"
            text = base if inside is None else base + (" Yes." if inside else " No.") if base.endswith("?") else base
            if inside is not None: more["y"] = 1 if inside else 2
        elif isinstance(st, ast.For):
            inside = how == "line" and nxt is not None and st.body[0].lineno <= nxt <= st.body[-1].end_lineno
            key = (id(fr), line)
            if inside:
                k = self.loop[key] = self.loop.get(key, -1) + 1
                if line in self.meta["iter"]: more["i"] = {b: k for b in self.meta["iter"][line]}; more["h"] = dict(hl or {}, **{b: [[k]] for b in self.meta["iter"][line]})
                T = [x.id for x in ast.walk(st.target) if isinstance(x, ast.Name)]
                text = self._fill(note, fr) if note else "Next: " + ", ".join(f"{t} = {words(fr.f_locals.get(t))}" for t in T if t != "_") + "." if any(t != "_" for t in T) else f"Round {k + 1}."
            elif how == "call": return
            else: self.loop.pop(key, None); text = "Nothing is left, so the loop ends."; more["i"] = {b: -1 for b in self.meta["iter"].get(line, [])}
        elif isinstance(st, ast.Return):
            if how == "call": text = pre or "First we need another answer."
            elif len(self.frames) <= 1 and not self.nest_class: text = (self._fill(note, fr, {"_": ret}) + " " if note else "") + (f"The answer is {words(ret, 90)}." if ret is not None else "Done.")
            else: text = self._fill(note, fr, {"_": ret}) if note else (f"Give back {words(ret)}." if ret is not None else "Go back.")
            more["r"] = 1
        elif isinstance(st, ast.Break): text = self._fill(note, fr) if note else "Stop the loop."
        elif isinstance(st, ast.Continue): text = self._fill(note, fr) if note else "Go on with the next one."
        elif how == "call": text = f"Now run {words_of(st.value.func)}." if isinstance(st, ast.Expr) and isinstance(st.value, ast.Call) else "First we need the answer of a smaller job."
        else:
            text = self._fill(note, fr) if note else self._auto(st, fr, pre)
        self._emit(line, text, fr, **more)
    def _auto(self, st, fr, pre):
        g = lambda n: words(self._ev(n, fr))
        u = lambda n: ast.unparse(n).replace("self.", "").replace("'", '"')
        try:
            if isinstance(st, ast.Assign):
                t, v = st.targets[-1], st.value
                if isinstance(t, ast.Tuple) and isinstance(v, ast.Tuple) and len(t.elts) == 2 and [ast.unparse(x) for x in t.elts] == [ast.unparse(x) for x in v.elts][::-1]: return f"Swap {g(t.elts[1])} and {g(t.elts[0])}." if g(t.elts[0]) != g(t.elts[1]) else "Swap them."
                E = [x for tt in st.targets for x in (tt.elts if isinstance(tt, ast.Tuple) else [tt])]
                src = ""
                if isinstance(v, ast.Call):
                    f = v.func; a = f.attr if isinstance(f, ast.Attribute) else getattr(f, "id", "")
                    if a == "popleft": src = f"Take the first one out of {u(f.value)}: "
                    elif a == "pop" and not v.args: src = f"Take the last one off {u(f.value)}: "
                    elif a == "heappop": src = f"Take the smallest out of {u(v.args[0])}: "
                if not src and len(E) == 1 and isinstance(E[0], ast.Name):
                    x = fr.f_locals[E[0].id]
                    if not x and isinstance(x, (list, dict, set, collections.deque)): return f"Start with an empty {'list' if isinstance(x, list) else 'set' if isinstance(x, set) else 'line' if isinstance(x, collections.deque) else 'dictionary'} {E[0].id}."
                    if _isnode(x): return f"{E[0].id} is now at {words(x)}."
                    if self.trie and isinstance(x, dict):
                        root = fr.f_locals.get(self.trie, getattr(fr.f_locals.get("self"), self.trie, None)); w = self._way(x, root) if isinstance(root, dict) else None
                        for f in self.frames:
                            if not w and isinstance(f.f_locals.get(self.trie), dict): w = self._way(x, f.f_locals[self.trie])
                        if w: return f"{E[0].id} starts at the top of the tree." if w == "/" else f"{E[0].id} goes on to {w[-1]}."
                P = []
                for x in E:
                    if isinstance(x, ast.Starred): x = x.value
                    if isinstance(x, ast.Subscript): i = u(x.value) + "[" + (words(self._ev(x.slice, fr)) if not isinstance(x.slice, ast.Slice) else u(x.slice)) + "]"; P.append(f"{i} is now {g(x)}")
                    elif isinstance(x, ast.Attribute) and not (isinstance(x.value, ast.Name) and x.value.id == "self"): P.append(f"{u(x)} now points to {g(x)}" if x.attr in ("next", "left", "right", "random") else f"{u(x)} is now {g(x)}")
                    else: P.append(f"{u(x)} = {g(x)}" if src else f"{u(x)} is now {g(x)}")
                s = src + ", ".join(P) + "."; return s
            if isinstance(st, ast.AugAssign):
                t = st.target; i = u(t)
                if isinstance(t, ast.Subscript): i = u(t.value) + "[" + words(self._ev(t.slice, fr)) + "]"
                return f"{i} is now {g(t)}."
            if isinstance(st, ast.Expr) and isinstance(st.value, ast.Call):
                c = st.value; f = c.func; a = f.attr if isinstance(f, ast.Attribute) else getattr(f, "id", ""); w = lambda k: g(c.args[k])
                if a == "append": return f"Put {w(0)} at the end of {u(f.value)}." if _ok(c.args[0]) else f"Put a new one at the end of {u(f.value)}."
                if a == "appendleft": return f"Put {w(0)} at the front of {u(f.value)}."
                if a == "add": return f"Remember {w(0)} in {u(f.value)}."
                if a == "pop" and not c.args: return f"Take the last one off {u(f.value)}."
                if a == "popleft": return f"Take the first one out of {u(f.value)}."
                if a == "remove" or a == "discard": return f"Take {w(0)} out of {u(f.value)}."
                if a == "heappush": return f"Put {w(1)} into {u(c.args[0])}."
                if a == "heappop": return f"Take the smallest out of {u(c.args[0])}."
                if a == "heapify": return f"Turn {u(c.args[0])} into a heap: the smallest is in front."
                if a == "sort": return f"Sort {u(f.value)}."
                if a == "reverse": return f"Turn {u(f.value)} around."
                if a in self.defs: return f"{a} is finished. We are back."
        except Exception: pass
        return "Do: " + u(st).split("\n")[0]

    # ---- called by Python for every line
    def __call__(self, fr, ev, arg):
        c = fr.f_code
        if c.co_filename != "your code" or c.co_name.startswith("<") and c.co_name != "<module>": return None
        if c.co_name == "<module>": return None
        if ev == "call":
            if c.co_name not in self.defs or fr.f_back is None: return None
            if self.pend:
                st = self.at.get(self.pend["line"]); self.pend["again"] = True; p = dict(self.pend); self._finish(None, "call"); self.wait.append(p)
            else: self.wait.append(None)
            self.args0[id(fr)] = {k: copy.copy(v) if isinstance(v, (list, dict, set)) else v for k, v in fr.f_locals.items()}; self.frames.append(fr)
            if len(self.frames) > 1 or self.nest_class: self._emit(c.co_firstlineno, self.start(c.co_name) + self._callname(fr) + ".", fr, k=1)
            return self
        if ev == "line":
            if self.pend and self.pend["fr"] is fr and self.pend["line"] == fr.f_lineno: return self      # a comprehension goes round inside one line
            if self.pend: self._finish(fr.f_lineno, "line")
            n = self.at.get(fr.f_lineno); pre = ""; hl = {}; wr = {}
            try:
                if isinstance(n, (ast.If, ast.While)): pre = self._cond(n.test, fr)
            except Exception: pre = ast.unparse(n.test)
            for b, ix, store in self.subs.get(fr.f_lineno, []):
                try:
                    k = [self._j(self._ev(i, fr)) for i in ix]
                    if k not in hl.setdefault(b, []): hl[b].append(k)
                    if store: wr.setdefault(b, []).append(k)
                except Exception: pass
            self.pend = {"fr": fr, "line": fr.f_lineno, "pre": pre, "hl": {k: v for k, v in hl.items() if v}, "wr": wr}
        elif ev == "return":
            if self.pend: self._finish(None, "return", arg)
            f = self.frames.pop() if self.frames else None; w = self.wait.pop() if self.wait else None
            for k in [k for k in self.loop if k[0] == id(fr)]: del self.loop[k]
            if w: self.pend = w; w["pre"] = w["pre"]
        return self
    nest_class = False
    def start(self, name): return "Start "

def trace(code, notes, spec, args):
    """Gives {"code", "steps", "meta", "ans"}."""
    notes = {int(k): v for k, v in notes.items()}; t = Tracer(code, notes); t.trie = spec.get("trie"); t.wait = []; t.args0 = {}
    g = {"__name__": "__main__", "ListNode": ListNode, "TreeNode": TreeNode, "Node": Node}
    exec(compile(code, "your code", "exec"), g); a = copy.deepcopy(args); kinds = spec.get("args") or [""] * len(a); old = sys.gettrace()
    fnode = t.defs[spec["fn"]]; t.nest = sum(isinstance(x, ast.FunctionDef) for x in ast.walk(fnode)) > 1 and not isinstance(fnode, ast.ClassDef) or any(isinstance(x, ast.Call) and getattr(x.func, "id", "") == spec["fn"] for x in ast.walk(fnode)); t.nest_class = isinstance(fnode, ast.ClassDef)
    try:
        if spec["ret"] == "class":
            ops, vals = a; got = [None]; sys.settrace(t); obj = g[spec["fn"]](*(build_args(spec["args"], vals[0]) if spec.get("args") else vals[0]))
            for o, v in zip(ops[1:], vals[1:]): t.pend = None; got.append(getattr(obj, o)(*v))
            sys.settrace(old); ans = got
        else:
            a = build_args(kinds, a); first = a[0] if a else None; sys.settrace(t); r = g[spec["fn"]](*a); sys.settrace(old)
            ans = _out("" if spec["ret"] == "arg0" and not (kinds and kinds[0]) else kinds[0] if spec["ret"] == "arg0" else spec["ret"], first if spec["ret"] == "arg0" else r)
    finally: sys.settrace(old)
    return {"steps": t.steps, "meta": {k: v for k, v in t.meta.items() if v}, "ans": ans, "cut": t.cut}

def trace_json(code, notes, spec, args):
    try: return json.dumps(trace(code, json.loads(notes), json.loads(spec), json.loads(args)))
    except BaseException as e: return json.dumps({"error": f"{type(e).__name__}: {e}"})
