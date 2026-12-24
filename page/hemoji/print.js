// Prints a picture made of cells, 24 to a side unless it says otherwise, in blood: shaded like a wet lump, bleeding from its lowest edges.
const INK = {
  r: ['#6d0f1e', '#a31429', '#dc1f3a', '#f54860', '#ff9aa8', '#faf1ec'],
  d: ['#3a0b13', '#560d1b', '#7d1224', '#a31429', '#c51b34', '#f54860'],
  w: ['#8f6464', '#b98f8c', '#dcbdb6', '#f0ddd5', '#faf1ec', '#ffffff'],
}
// Flat ink, for a mark on a face: no light falls on it and it puts no edge in what it lies on.
const FLAT = { K: '#170809', W: '#faf1ec', R: '#dc1f3a', D: '#7d1224' }

// The pen. A shape is a test on a cell's middle; `ink` is r(ed), d(ark) or w(hite, bone), a flat one, or '' to cut.
export class Pen {
  constructor(n = 24) { this.n = n; this.cells = Array(n * n).fill('') }
  put(ink, test) { const N = this.n; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (test(x + .5, y + .5)) this.cells[y * N + x] = ink; return this }
  oval(ink, x, y, a, b = a) { return this.put(ink, (u, v) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 <= 1) }
  box(ink, x, y, w, h) { return this.put(ink, (u, v) => u > x && u < x + w && v > y && v < y + h) }
  line(ink, w, ...p) {
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [a, b, c, d] = p.slice(i, i + 4), l = (c - a) ** 2 + (d - b) ** 2 || 1
      this.put(ink, (u, v) => { const t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / l)); return Math.hypot(u - a - t * (c - a), v - b - t * (d - b)) <= w / 2 })
    }
    return this
  }
  poly(ink, ...p) {
    return this.put(ink, (u, v) => {
      let odd = false
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
        if ((p[i + 1] > v) != (p[j + 1] > v) && u < (p[j] - p[i]) * (v - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) odd = !odd
      return odd
    })
  }
  ring(ink, x, y, r, w, from = -9, to = 9) { return this.put(ink, (u, v) => { const a = Math.atan2(v - y, u - x); return Math.abs(Math.hypot(u - x, v - y) - r) <= w / 2 && a >= from && a <= to }) }
  // Rows of '#', for what is quicker to draw than to say.
  rows(ink, x, y, ...rows) { const N = this.n; rows.forEach((row, j) => [...row].forEach((c, i) => { if (c != ' ' && c != '.') { const at = (y + j) * N + x + i; if (x + i >= 0 && x + i < N && at >= 0 && at < N * N) this.cells[at] = c == '#' ? ink : c == 'x' ? '' : c } })); return this }
  text(ink, x, y, s, big = 1) { for (const c of s) { const g = FONT[c]; this.rows(ink, x, y, ...g.flatMap(r => Array(big).fill([...r].map(q => q.repeat(big)).join('')))); x += (g[0].length + 1) * big } return this }
  // The left half again on the right.
  mirror() { const N = this.n; for (let y = 0; y < N; y++) for (let x = 0; x < N / 2; x++) this.cells[y * N + N - 1 - x] = this.cells[y * N + x]; return this }
}

const FONT = {
  0: ['###', '# #', '# #', '# #', '###'], 1: [' # ', '## ', ' # ', ' # ', '###'], 4: ['# #', '# #', '###', '  #', '  #'],
  B: ['## ', '# #', '## ', '# #', '## '], E: ['###', '#  ', '## ', '#  ', '###'], F: ['###', '#  ', '## ', '#  ', '#  '], G: ['###', '#  ', '# #', '# #', '###'], H: ['# #', '# #', '###', '# #', '# #'], I: ['###', ' # ', ' # ', ' # ', '###'], L: ['#  ', '#  ', '#  ', '#  ', '###'],
  N: ['#  #', '## #', '# ##', '#  #', '#  #'], O: ['###', '# #', '# #', '# #', '###'], P: ['###', '# #', '###', '#  ', '#  '], R: ['## ', '# #', '## ', '# #', '# #'], T: ['###', ' # ', ' # ', ' # ', ' # '],
  U: ['# #', '# #', '# #', '# #', '###'], W: ['#   #', '# # #', '# # #', '# # #', ' # # '],
}

const noise = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n) }

// Where it bleeds: the lowest edges of the red, never two next to each other.
function wounds(cells, seed, N) {
  const feet = []
  for (let x = 2; x < N - 2; x++) {
    let y = N - 1
    while (y >= 0 && !cells[y * N + x]) y--
    if (y > N / 3 && y < N - 2 && 'rd'.includes(cells[y * N + x])) feet.push({ x, y, rank: y + 5 * noise(x, seed) })
  }
  feet.sort((a, b) => b.rank - a.rank)
  const out = []
  for (const f of feet) if (out.length < 3 && out.every(o => Math.abs(o.x - f.x) > 3)) out.push(f)
  return out
}

// `t` goes from 0 to 1 and round again. Gives the cells to print: [x, y, how much of the cell, colour].
export function print(icon, t = icon.still ?? .3) {
  const pen = new Pen(icon.n), N = pen.n
  icon.draw(pen, t)
  const c = pen.cells, seed = icon.name.length * 7 + icon.name.charCodeAt(0)
  const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? '' : c[y * N + x]
  // Two knocks, like the heart in marrow.
  const knock = Math.max(Math.exp(-((t * 2 % 1) * 9)), .6 * Math.exp(-(((t * 2 + .8) % 1) * 9)))
  const out = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const m = at(x, y)
    if (!m) continue
    if (FLAT[m]) { out.push([x, y, 1, FLAT[m]]); continue }
    // How the surface leans: away from its own nearest edges.
    let nx = 0, ny = 0
    if (!pen.heat) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if ((i || j) && at(x + i, y + j) != m && !FLAT[at(x + i, y + j)]) { const w = 1 / (i * i + j * j); nx += i * w; ny += j * w }
    const l = Math.hypot(nx, ny), s = Math.min(l * .3, .86) / (l || 1)
    nx *= s; ny *= s
    const nz = Math.sqrt(1 - nx * nx - ny * ny)
    const lit = Math.max(0, -.5 * nx - .62 * ny + .6 * nz)
    // A picture that knows its own light, like the heart, says so.
    const heat = pen.heat ? pen.heat[y * N + x] : .1 + .72 * lit + .22 * lit ** 6 + .14 * (noise(x, y) - .5) + (m == 'r' ? .1 * knock : 0) + (m == 'w' ? .16 : 0)
    const k = heat > .98 ? 5 : heat > .84 ? 4 : heat > .66 ? 3 : heat > .4 ? 2 : heat > .24 ? 1 : 0
    out.push([x, y, pen.heat ? 1 : Math.min(1, .74 + .34 * lit), INK[m][k]])
  }
  if (!icon.dry) wounds(c, seed, N).forEach((f, i) => {
    const u = (t + i * .37 + noise(seed, i)) % 1, grown = Math.min(1, u / .62), ink = INK.r
    const long = Math.round(2.4 * grown * (u < .7 ? 1 : Math.max(0, 1 - (u - .7) * 8)))
    for (let j = 1; j <= long; j++) if (f.y + j < N) out.push([f.x, f.y + j, j == long ? .95 : .6, ink[j == long ? 3 : 2]])
    if (u >= .7) { const y = f.y + 2 + Math.round(90 * (u - .7) ** 2); if (y < N) out.push([f.x, y, .9, ink[3]]) }
  })
  return out
}

export function svg(icon, t) {
  const by = new Map()
  for (const [x, y, full, ink] of print(icon, t)) { const w = +(Math.sqrt(full) * .92).toFixed(2), o = (1 - w) / 2; by.set(ink, (by.get(ink) ?? '') + `M${+(x + o).toFixed(2)} ${+(y + o).toFixed(2)}h${w}v${w}h-${w}z`) }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.n ?? 24} ${icon.n ?? 24}">` + [...by].map(([ink, d]) => `<path fill="${ink}" d="${d}"/>`).join('') + '</svg>'
}

// The same as pixels, RGBA, on nothing: whole pixels to a cell and a gap between cells, so it stays sharp.
export function pixels(icon, size, t) {
  const n = icon.n ?? 24, cell = Math.max(1, Math.floor(size / n)), pad = (size - n * cell) >> 1, out = new Uint8ClampedArray(size * size * 4)
  for (const [x, y, full, ink] of print(icon, t)) {
    const gap = cell < 5 ? 0 : Math.max(1, Math.round(cell * (1 - Math.sqrt(full) * .92))), rgb = parseInt(ink.slice(1), 16), from = gap >> 1
    for (let j = from; j < cell - gap + from; j++) for (let i = from; i < cell - gap + from; i++)
      out.set([rgb >> 16, rgb >> 8 & 255, rgb & 255, 255], ((pad + y * cell + j) * size + pad + x * cell + i) * 4)
  }
  return out
}
