"""Anton with torn edges, for the film's big words. usage: torn.py Anton-Regular.ttf out.ttf"""
import sys, math, numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools import subset
src, out = sys.argv[1:]
f = TTFont(src); o = subset.Options(); o.layout_features = ["kern"]; o.name_IDs = [0, 13, 14]; o.hinting = False
s = subset.Subsetter(o); s.populate(text="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,?!'×/:-"); s.subset(f)
U = f["head"].unitsPerEm; gs = f.getGlyphSet(); rng = np.random.default_rng(11)
STEP, AMP = U * .017, U * .0085
def flat(rec):
    cs, cur = [], []
    for op, a in rec:
        if op == "moveTo": cur = [a[0]]
        elif op == "lineTo": cur.append(a[0])
        elif op == "qCurveTo":
            pts = [cur[-1], *a]
            on = pts[0]
            for i in range(1, len(pts) - 1):
                c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                for t in np.linspace(0, 1, 9)[1:]: cur.append(((1 - t) ** 2 * on[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * on[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]))
                on = e
        elif op in ("closePath", "endPath"): cs.append(np.array(cur, float)); cur = []
    return cs
def noise(n, waves):
    """Smooth and closed: `waves` bumps around."""
    k = np.arange(1, max(3, waves)); a = rng.standard_normal(len(k)); p = rng.uniform(0, 2 * np.pi, len(k)); t = np.arange(n)[:, None] / n * 2 * np.pi
    v = (np.sin(t * k + p) * a).sum(1); return v / (np.abs(v).max() + 1e-9)
def tear(c):
    c = np.vstack([c, c[:1]]); d = np.hypot(*np.diff(c, axis=0).T); keep = np.r_[True, d > 1e-6]; c = c[keep]; d = np.hypot(*np.diff(c, axis=0).T); L = np.r_[0, d.cumsum()]
    n = max(8, int(L[-1] / STEP)); t = np.linspace(0, L[-1], n, endpoint=False); x, y = np.interp(t, L, c[:, 0]), np.interp(t, L, c[:, 1])
    tx, ty = np.roll(x, -1) - np.roll(x, 1), np.roll(y, -1) - np.roll(y, 1); h = np.hypot(tx, ty) + 1e-9
    a = AMP * (.75 * noise(n, int(L[-1] / (U * .05))) + .55 * noise(n, int(L[-1] / (U * .02))) + .10 * rng.uniform(-1, 1, n)) * 1.5
    return np.stack([x - ty / h * a, y + tx / h * a], 1)
glyf = f["glyf"]
for g in f.getGlyphOrder():
    pen = DecomposingRecordingPen(gs); gs[g].draw(pen); p = TTGlyphPen(None)
    for c in flat(pen.value):
        q = tear(c); p.moveTo(tuple(map(round, q[0]))); [p.lineTo(tuple(map(round, v))) for v in q[1:]]; p.closePath()
    glyf[g] = p.glyph()
for r in f["name"].names[:]: 
    if r.nameID in (1, 3, 4, 6): f["name"].removeNames(nameID=r.nameID)
for i, v in {1: "Marrow Torn", 2: "Regular", 3: "Marrow Torn 1", 4: "Marrow Torn", 6: "MarrowTorn-Regular"}.items(): f["name"].setName(v, i, 3, 1, 0x409)
f.save(out); print(out, U)
