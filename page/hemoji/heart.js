// The heart that beats in the middle of marrow's Flow, as view/heart.blood shapes and lights it.
// A piece is a tube: x, y, radius at one end, the same at the other, how near it is, how much a beat swells it,
// how much lighter it is, and 1 when its far end is cut open.
const FLESH = [
  [-.38, -.34, .125, -.34, -.9, .1, -.06, .1, -.1, 1],
  [-.21, .55, .1, -.21, .8, .095, -.45, .1, -.22, 1],
  [-.14, -.36, .15, -.1, -.64, .165, .06, .2, .04, 0],
  [-.1, -.64, .165, .09, -.76, .16, .05, .2, .04, 0],
  [.09, -.76, .16, .29, -.65, .14, 0, .2, .02, 0],
  [.29, -.65, .14, .37, -.42, .12, -.16, .2, -.04, 0],
  [-.05, -.8, .075, -.15, -1.06, .068, .02, .2, 0, 1],
  [.05, -.86, .055, .04, -1.08, .052, -.06, .2, -.06, 1],
  [.14, -.84, .068, .19, -1.05, .062, 0, .2, 0, 1],
  [.2, -.44, .15, .6, -.54, .088, -.02, .18, 0, 1],
  [.4, -.34, .1, .6, -.37, .068, -.1, .12, -.08, 1],
  [-.38, -.2, .2, -.46, .03, .185, .08, .1, -.04, 0],
  [-.3, -.26, .12, -.22, -.24, .08, .24, .1, 0, 0],
  [.38, -.26, .13, .5, -.13, .09, .2, .1, -.02, 0],
  [.2, .16, .43, .33, .69, .29, .06, -.09, -.04, 0],
  [-.05, .18, .52, .27, .64, .33, 0, -.09, -.04, 0],
  [0, -.12, .23, .2, -.44, .155, .2, .2, .02, 0],
]
const VENTRICLES = [14, 15], MUSCLE = [11, 14, 15, 16]
// Arteries: from, to, how thick. Then where wet muscle shines: middle, size, how bright.
const THREADS = [
  [.27, -.16, .25, .1, .024],
  [.25, .1, .22, .36, .024],
  [.22, .36, .26, .62, .02],
  [.26, .62, .32, .84, .015],
  [.25, .06, .42, .24, .016],
  [.42, .24, .5, .5, .014],
  [.22, .34, .36, .56, .015],
  [.36, .56, .44, .76, .013],
  [.25, .02, .02, .06, .016],
  [.02, .06, -.18, .2, .014],
  [.23, .24, .06, .42, .015],
  [.06, .42, 0, .64, .013],
  [-.42, .04, -.24, .08, .015],
  [-.24, .08, -.12, .22, .013],
  [-.44, .08, -.36, .38, .015],
  [-.36, .38, -.14, .62, .014],
  [-.14, .62, .06, .8, .013],
  [-.36, .38, -.2, .42, .012],
  [-.2, .42, -.1, .52, .012],
  [.02, .06, 0, .24, .012],
  [.42, .24, .38, .38, .012],
  [.27, .72, .14, .82, .012],
  [.5, .5, .52, .64, .012],
]
const SHEEN = [[.38, .1, .1, .16, .42], [-.24, .2, .16, .12, .36], [.4, .44, .07, .16, .2], [-.02, .36, .12, .1, .16]]

const along = (x, y, a, b, c, d) => ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)
const clamp = t => Math.max(0, Math.min(1, t))

// How much light falls on it at a place, or nothing beside it. `thin` is the least an artery can be and still show.
function flesh(x, y, knock, thin) {
  let top = -9, on = -1, n, tint, mouth
  FLESH.forEach(([a, b, r0, c, d, r1, z, pump, light, open], q) => {
    const t = clamp(along(x, y, a, b, c, d)), r = (r0 + (r1 - r0) * t) * (1 + pump * knock)
    const ex = x - a - t * (c - a), ey = y - b - t * (d - b), up = Math.sqrt(r * r - ex * ex - ey * ey)
    if (!(up > 0)) return
    const long = Math.hypot(c - a, d - b), past = ((x - c) * (c - a) + (y - d) * (d - b)) / long, side = ((y - d) * (c - a) - (x - c) * (d - b)) / long
    const hole = open ? ((past / .42) ** 2 + side ** 2) / (r * r) : 9
    if (open && hole >= 1 && past > 0 || z + up * .8 <= top) return
    top = z + up * .8; on = q; n = [ex / r, ey / r, up / r]; tint = light; mouth = hole
  })
  if (on < 0) return
  if (mouth < 1) return mouth < .5 ? .02 : .74
  const lam = Math.max(0, .72 * n[2] - .42 * n[0] - .55 * n[1]), gloss = lam ** 16, strand = Math.sin((y + x * .45 + .5 * x * x) * 62)
  let tone = .08 + .62 * lam + tint + .08 * knock + .34 * gloss - (n[2] < .36 ? .24 : 0)
  if (MUSCLE.includes(on)) tone += strand * (.03 + .13 * gloss)
  if (!VENTRICLES.includes(on)) return tone
  for (const [a, b, w, h, s] of SHEEN) tone += s * Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2) * (.55 + .75 * strand)
  const near = Math.min(...THREADS.map(([a, b, c, d, r]) => { const t = clamp(along(x, y, a, b, c, d)); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) - Math.max(r, thin) }))
  return near < 0 ? Math.max(tone, .46) + .26 : near < .03 ? tone - .2 : tone
}

export function heart(p, t) {
  const knock = Math.max(Math.exp(-((t * 2 % 1) * 7)), .5 * Math.exp(-(((t * 2 + .75) % 1) * 7))), size = p.n / 2.22
  p.heat = []
  for (let j = 0; j < p.n; j++) for (let i = 0; i < p.n; i++) {
    const tone = flesh((i + .5 - p.n / 2) / size, (j + .5) / size - 1.14, knock, .42 / size)
    if (tone == null) continue
    p.cells[j * p.n + i] = 'r'
    p.heat[j * p.n + i] = tone
  }
}
