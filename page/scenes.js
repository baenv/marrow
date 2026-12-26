// The moving pictures of the page: the notes and what they get, a fix on trial, and the one way out.
import { ACCENT, CORAL, DEEP, FAINT, TAU, still, clamp, ease, mix, fade, mist, dot, vessel, scene, heart, bead, tube, beat, line, bend, curve, write, stamp } from './blood.js'
import './bleed.js'

const $ = id => document.getElementById(id)
const TEXT = px => `${px}px "marrow text"`, BOLD = px => `${px}px "marrow bold"`, TORN = px => `${px}px "marrow torn"`
const LINE = '#4a4a4a'

// 1. Every note hangs from the heart, on a vessel as thick as Claude's use of it.
export function fed(rows) {
  const notes = rows.map(([, name, uses, verdict, why]) => ({ name, uses: +uses, verdict, why })).sort((a, b) => b.uses - a.uses)
  // The most used in the middle, the dry ones at the ends.
  const order = notes.reduce((all, n, i) => i % 2 ? [n, ...all] : [...all, n], [])
  const EVERY = 3.4, most = notes[0].uses
  let hx, hy, hs, now = -1, at = 0, held = -99
  order.forEach((n, i) => {
    const b = n.el = document.createElement('button')
    b.type = 'button'
    b.append(n.name, Object.assign(document.createElement('small'), { textContent: n.uses ? `${n.uses}×` : 'never' }))
    b.onclick = () => { held = s.t; at = s.t; choose(i); s.paint() }
    $('hung').append(b)
  })
  function choose(i) {
    now = i
    const n = order[i], v = document.createElement('b'), name = document.createElement('b')
    order.forEach((o, k) => o.el.setAttribute('aria-pressed', String(k == i)))
    v.className = n.verdict == 'fix' || n.verdict == 'check' ? 'stamp' : ''; v.textContent = n.verdict; name.textContent = n.name
    $('why').replaceChildren(name, ' ', v, document.createElement('br'), n.why)
  }
  const s = scene('fed', W => W < 700 ? 400 : 500, ({ W, small }) => {
    hs = small ? 62 : 104; hx = W / 2; hy = small ? 84 : 128
    const base = small ? 288 : 372, step = small ? 34 : 62, levels = small ? 3 : 2
    order.forEach((n, i) => {
      n.x = W * (i + .5) / order.length; n.y = base + i % levels * step
      const from = [hx + (n.x - hx) * .05, hy + hs * .82], path = curve([from, [mix(hx, n.x, .1), n.y - (small ? 70 : 110)], [n.x, from[1] + 10], [n.x, n.y - 16]])
      n.tube = vessel(path, n.uses ? (small ? 1 : 1.5) + Math.sqrt(n.uses) * (small ? .7 : 1.15) : 1, !n.uses || n.verdict == 'gone')
      n.el.style.cssText = `left:${n.x}px;top:${n.y - 22}px;width:${W / order.length * (small ? 1 : 1.7)}px`
    })
  }, (g, { t, small }) => {
    if (now < 0 || t - at > EVERY && t - held > 12) { at = t; choose((now + 1) % order.length) }
    order.forEach((n, i) => {
      const gone = n.verdict == 'gone', every = Math.max(.8, 7 / Math.max(1, n.uses)), a = (t + i * .37) % every, fresh = n.uses && !gone
      tube(g, n.tube, 1, fresh && a < 1.1 ? [a / 1.05] : [])
      const hit = fresh ? fade(a, 1, .22) : 0, me = i == now, k = (small ? .9 : 1.45) * (1 + .18 * (me ? ease((t - at) / .25) : 0))
      if (gone) {
        // Deleted: what is left of it falls, over and over.
        for (let d = 0; d < 26; d++) { const f = (t * .4 + mist(d, 5)) % 1; g.globalAlpha = 1 - f; dot(g, n.x + (mist(d * 3, 1) - .5) * 26 * k, n.y + (mist(d * 2, 9) - .5) * 20 + 60 * f * f, 1, FAINT) }
        g.globalAlpha = 1
      } else bead(g, n.x, n.y, n.uses ? Math.round(7 + 4 * Math.sqrt(n.uses / most)) : 6, !!n.uses, hit, k)
      if (me) { g.strokeStyle = CORAL; g.globalAlpha = .9; g.beginPath(); g.arc(n.x, n.y, (small ? 17 : 29) + 5 * fade(t, at, .25), 0, TAU); g.stroke(); g.globalAlpha = 1 }
    })
    heart(g, hx, hy, hs, beat(t))
  }, 1)
}

// 2. The same three questions, asked with the old note and then with the new one.
{
  const TRIALS = { good: [[1, 0, 0], [1, 1, 1]], bad: [[1, 1, 0], [1, 0, 0]] }
  const RUN = 2.2, SECOND = 2.9, DONE = SECOND + RUN + .3, OVER = 9.5
  let which = 'good', lanes, big
  const keys = [...document.querySelectorAll('[data-trial]')]
  const s = scene('trial', W => W < 700 ? 330 : 350, ({ W, small }) => {
    const x0 = small ? 62 : 130, x1 = W - (small ? 66 : 220)
    big = small ? 34 : 64
    lanes = [small ? 82 : 86, small ? 218 : 236].map(y => ({ y, x0, x1, at: [.24, .55, .86].map(k => mix(x0, x1, k)), v: vessel(line([x0, y], [x1, y]), small ? 2.6 : 4, false), dry: vessel(line([x0, y], [x1, y]), 1, true) }))
  }, (g, { W, t, small }) => {
    if (t > OVER && !still) { s.t = t = 0; which = which == 'good' ? 'bad' : 'good'; mark() }
    lanes.forEach(({ y, x0, x1, at, v, dry }, i) => {
      const a = t - i * SECOND, k = clamp(a / RUN), right = TRIALS[which][i], w = small ? 40 : 84, h = small ? 52 : 104
      g.globalAlpha = i && a < 0 ? .3 : 1
      // The note: lines of ink, and one that is out of date.
      g.strokeStyle = i ? DEEP : LINE; g.strokeRect(.5, y - h / 2 + .5, w, h)
      for (let r = 0; r < 6; r++) for (let x = 7; x < w - 6 - 18 * mist(r * 3 + i, 2); x += 3) dot(g, x, y - h / 2 + h * (r + 1) / 7, small ? .8 : 1.1, i ? (r == 2 || r == 3 ? CORAL : ACCENT) : '#777')
      write(g, i ? 'new note' : 'old note', 0, y - h / 2 - 12, TEXT(small ? 13 : 15), '#a2a2a2')
      tube(g, dry, 1, [])
      if (k > 0) tube(g, v, k, k < 1 ? [k] : [])
      let score = 0
      at.forEach((x, q) => {
        const since = a - RUN * (x - x0) / (x1 - x0), met = since > 0, ok = met && right[q]
        score += ok ? 1 : 0
        dot(g, x, y, small ? 15 : 25, '#0a0a0a')
        bead(g, x + (met && !ok ? 6 * Math.sin(since * 42) * fade(since, 0, .2) : 0), y, ok ? 11 : 8, ok, ok ? fade(since, 0, .3) : 0, small ? .9 : 1.5)
        if (!i) write(g, small ? `${q + 1}` : `question ${q + 1}`, x, y - (small ? 30 : 48), TEXT(small ? 13 : 15), '#a2a2a2', 'center')
      })
      if (a > 0) write(g, `${score}/3`, W, y + big * .38, TORN(big), score > 1 ? ACCENT : '#8a8a8a', 'right')
      g.globalAlpha = 1
    })
    if (t > DONE) stamp(g, which == 'good' ? 'better: it is saved' : 'worse: it waits for you', W / 2, small ? 312 : 340, BOLD(small ? 15 : 19), 'center')
  }, DONE + 1)
  const mark = () => keys.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.trial == which)))
  for (const b of keys) b.onclick = () => { which = b.dataset.trial; s.t = still ? DONE + 1 : 0; mark(); s.paint() }
  mark()
}

// 3. Everything runs round inside the Mac. The way out is dry until you ask.
{
  const OPEN = .5, OUT = 1.5, BACK = 3.6, SHUT = 4.8
  let hx, hy, hs, box, far, loop, out, dry, gate, asked = -99
  const s = scene('way', W => W < 700 ? 380 : 340, ({ W, small }) => {
    box = small ? { x: 0, y: 24, w: W - 1, h: 214 } : { x: 0, y: 24, w: W * .56, h: 300 }
    hs = small ? 56 : 92; hx = small ? W * .3 : W * .16; hy = box.y + box.h * .5
    far = small ? [W * .5, 336] : [W * .88, hy]
    const right = small ? W * .8 : box.w - 90, up = hy - box.h * .3, low = hy + box.h * .3
    loop = [[[hx + hs * .3, hy - hs * .3], [hx + hs, up - 12], [right, up - 22], [right, hy]], [[right, hy], [right, low + 22], [hx + hs, low + 12], [hx + hs * .3, hy + hs * .4]]].map(p => vessel(curve(p), small ? 2.4 : 3.4, false))
    gate = small ? [W * .5, box.y + box.h] : [box.w, hy]
    const path = small ? curve([[right, hy], [right, hy + 60], [gate[0], gate[1] - 50], far]) : line([right, hy], far)
    out = vessel(path, small ? 2.6 : 4, false); dry = vessel(path, 1, true)
  }, (g, { W, t, small }) => {
    if (!still && t - asked > 11) asked = t + 1.5
    const a = t - asked, open = ease(a / OPEN) * (1 - ease((a - SHUT) / .5)), flow = a > OPEN && a < SHUT
    g.strokeStyle = LINE; g.setLineDash([4, 5]); g.strokeRect(box.x + .5, box.y + .5, box.w, box.h); g.setLineDash([])
    write(g, 'your Mac', 14, box.y + 28, TEXT(15), '#a2a2a2')
    loop.forEach((v, i) => { const p = t % 2.2 / 1.1 - i; tube(g, v, 1, p > 0 && p < 1 ? [p] : []) })
    tube(g, dry, 1, [])
    if (flow) {
      const k = clamp((a - OPEN) / (OUT - OPEN)), home = clamp((a - BACK) / (SHUT - BACK))
      tube(g, out, home ? 1 - home : k, home ? [1 - home] : k < 1 ? [k] : [(t * .9) % 1], home > 0)
    }
    // The gate: two halves that slide apart.
    const [x, y] = gate, gap = 4 + 17 * open
    g.fillStyle = open > .5 ? '#fff' : '#b9b9b9'
    for (const q of [-1, 1]) small ? g.fillRect(q < 0 ? x - gap - 34 : x + gap, y - 3, 34, 7) : g.fillRect(x - 3, q < 0 ? y - gap - 46 : y + gap, 7, 46)
    if (gap < 6) small ? g.fillRect(x - 6, y - 3, 12, 7) : g.fillRect(x - 3, y - 6, 7, 12)
    bead(g, ...far, 10, flow && a > OUT, flow ? fade((a - OUT) % .9, 0, .25) : 0, small ? 1.1 : 1.6)
    write(g, 'Anthropic', far[0], far[1] + (small ? 36 : 62), TEXT(15), flow ? '#fff' : '#7d7d7d', 'center')
    if (!small) write(g, open > .5 ? 'open while Claude works' : 'shut', x + 18, y - 34, TEXT(15), open > .5 ? '#fff' : '#7d7d7d')
    heart(g, hx, hy, hs, beat(t))
  }, 2.6)
  if (still) asked = 0
  $('ask-now').onclick = () => { asked = s.t; if (still) { asked = 0; s.t = s.t > 5 ? 2.6 : 6; s.paint() } }
}
