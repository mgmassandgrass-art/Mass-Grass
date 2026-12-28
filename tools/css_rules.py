"""A small CSS reader for our own hand-written files: walk(css) gives nested blocks, split_sel() the parts of a selector list.
Used by drafts/ref-home/_src/to_web.py to take the shared shell (header, footer, bag, buttons) out of the reference styles."""
import re


def blocks(css):
    """[(prelude, body or None)] at one level; comments dropped, strings and url() kept whole."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, i, n, start = [], 0, len(css), 0
    while i < n:
        c = css[i]
        if c in '"\'':
            j = i + 1
            while css[j] != c or css[j - 1] == '\\': j += 1
            i = j + 1; continue
        if c == '(':
            d, j = 1, i + 1
            while d:
                if css[j] in '"\'':
                    q = css[j]; j += 1
                    while css[j] != q or css[j - 1] == '\\': j += 1
                elif css[j] == '(': d += 1
                elif css[j] == ')': d -= 1
                j += 1
            i = j; continue
        if c == ';' :
            out.append((css[start:i].strip(), None)); i += 1; start = i; continue
        if c == '{':
            d, j = 1, i + 1
            while d:
                if css[j] in '"\'':
                    q = css[j]; j += 1
                    while css[j] != q or css[j - 1] == '\\': j += 1
                elif css[j] == '{': d += 1
                elif css[j] == '}': d -= 1
                j += 1
            out.append((css[start:i].strip(), css[i + 1:j - 1])); i = j; start = i; continue
        i += 1
    return [x for x in out if x[0]]


def split_sel(sel):
    parts, d, cur = [], 0, ''
    for c in sel:
        if c in '([': d += 1
        if c in ')]': d -= 1
        if c == ',' and not d: parts.append(cur.strip()); cur = ''
        else: cur += c
    return [p for p in parts + [cur.strip()] if p]


def keep(css, want, root=True):
    """The rules whose selector part passes want(part); @media / @supports filtered inside, @keyframes only when used."""
    frames, res = {}, []
    def walk(src):
        o = []
        for pre, body in blocks(src):
            if body is None: continue
            if pre.startswith('@keyframes'): frames[pre.split()[1]] = body; continue
            if pre.startswith('@font-face'):
                if root: o.append('@font-face{' + body.strip() + '}')
                continue
            if pre.startswith('@'):
                inner = walk(body)
                if inner: o.append(pre + '{' + ''.join(inner) + '}')
                continue
            ps = [p for p in split_sel(pre) if (root and p == ':root') or want(p)]
            if ps: o.append(','.join(ps) + '{' + re.sub(r'\s*\n\s*', '', body).strip() + '}')
        return o
    res = walk(css)
    text = '\n'.join(res)
    for name, body in frames.items():
        if re.search(r'animation[^;}]*\b' + re.escape(name) + r'\b', text): text += '\n@keyframes %s{%s}' % (name, re.sub(r'\s*\n\s*', '', body))
    return text
