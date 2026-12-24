// The heart that beats in the middle of marrow's Flow, as view/heart.blood shapes it: tubes and lumps, seen from the front.
// Each is x, y, radius at one end, the same at the other, how near it is, and how much a beat swells it.
const FLESH = [
  [-.46, -.4, .125, -.43, -1.02, .105, -.12, .1],
  [-.46, .14, .13, -.44, .84, .1, -.25, .1],
  [-.05, -.42, .19, -.1, -.8, .165, .02, .16],
  [-.1, -.8, .165, .1, -.98, .16, -.02, .16],
  [.1, -.98, .16, .36, -.86, .145, -.08, .16],
  [.36, -.86, .145, .43, -.55, .13, -.2, .16],
  [-.06, -.95, .062, -.12, -1.22, .05, -.08, .16],
  [.09, -1, .058, .09, -1.26, .048, -.08, .16],
  [.25, -.98, .058, .31, -1.22, .048, -.1, .16],
  [.4, -.52, .12, .74, -.62, .085, -.16, .12],
  [.42, -.34, .1, .76, -.3, .075, -.18, .12],
  [-.5, -.2, .27, -.46, .14, .29, .04, .1],
  [.5, -.26, .17, .6, -.04, .15, .1, .1],
  [.14, .04, .57, .27, .54, .38, 0, -.075],
  [-.12, .14, .49, .12, .48, .38, .14, -.075],
  [.06, -.22, .185, .27, -.6, .155, .22, .14],
  [-.36, -.3, .12, -.18, -.24, .08, .36, .1],
]
const THREADS = [[[.24, -.26], [.3, .02], [.27, .3], [.35, .54], [.31, .8]], [[.3, .02], [.46, .2], [.53, .42]], [[.27, .3], [.42, .46], [.47, .62]], [[-.24, -.14], [-.28, .12], [-.18, .4], [0, .62]], [[-.18, .4], [0, .46], [.12, .66]], [[.27, .3], [.1, .26], [0, .14]]]

const near = (x, y, x0, y0, x1, y1) => Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)))

export function heart(p, t) {
  const knock = Math.max(Math.exp(-((t * 2 % 1) * 7)), .5 * Math.exp(-(((t * 2 + .75) % 1) * 7)))
  p.lean = []
  for (let j = 0; j < p.n; j++) for (let i = 0; i < p.n; i++) {
    const x = (i + .5 - p.n / 2) / 16.5, y = (j + .5) / 16.5 - 1.3
    let top = -9, on
    for (const f of FLESH) {
      const [x0, y0, r0, x1, y1, r1, z, pump] = f, u = near(x, y, x0, y0, x1, y1)
      const r = (r0 + (r1 - r0) * u) * (1 + pump * knock), ex = x - x0 - u * (x1 - x0), ey = y - y0 - u * (y1 - y0), up = r * r - ex * ex - ey * ey
      if (up > 0 && z + Math.sqrt(up) > top) { top = z + Math.sqrt(up); on = f; p.lean[j * p.n + i] = [ex / r, ey / r] }
    }
    if (!on) continue
    const thread = on[2] > .26 && THREADS.some(l => l.slice(1).some(([c, d], k) => { const [a, b] = l[k], u = near(x, y, a, b, c, d); return Math.hypot(x - a - u * (c - a), y - b - u * (d - b)) < .033 }))
    p.cells[j * p.n + i] = thread ? 'D' : on[0] < -.4 && on[2] < .2 ? 'd' : 'r'
  }
}
