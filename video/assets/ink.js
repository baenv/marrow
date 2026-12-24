// Halftone ink: square dots on staggered rows, the way the app draws. A dot's size is a function of
// where it is and the time, so any frame can be drawn on its own. CUES is a copy of cues.json: `sh cues.sh` writes it.
window.Ink = {
  RED: "#dc1f3a",
  clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  /// Draws dots `pitch` apart over a box. `dot(x, y)` returns [size 0..1, color], or nothing.
  dots(ctx, [x0, y0, w, h], pitch, dot) {
    const first = Math.floor(y0 / pitch), last = Math.ceil((y0 + h) / pitch)
    for (let r = first; r <= last; r++) {
      const y = r * pitch, shift = (r & 1) * pitch / 2
      for (let x = Math.floor(x0 / pitch) * pitch + shift; x <= x0 + w + pitch; x += pitch) {
        const d = dot(x, y)
        if (!d || d[0] <= 0.02) continue
        const s = d[0] * pitch
        ctx.fillStyle = d[1]
        ctx.fillRect(x - s / 2, y - s / 2, s, s)
      }
    }
  },
  /// Dots that grow until they cover the frame, spreading from a point. `p` runs 0 to 1.
  flood(ctx, p, color, cx = 960, cy = 540) {
    if (p <= 0) return
    if (p >= 1) { ctx.fillStyle = color; ctx.fillRect(0, 0, 1920, 1080); return }
    Ink.dots(ctx, [0, 0, 1920, 1080], 40, (x, y) => [1.05 * Ink.clamp(p * 2 - Math.hypot(x - cx, y - cy) / 1110), color])
  },
  /// Runs `draw(t)` on a canvas at every seek of a timeline.
  paint(tl, canvas, seconds, draw) {
    const ctx = canvas.getContext("2d"), at = { t: 0 }
    const go = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); draw(ctx, at.t) }
    tl.fromTo(at, { t: 0 }, { t: seconds, duration: seconds, ease: "none", onUpdate: go }, 0)
    go()
  },
  /// The same numbers every time, from a seed.
  dice(seed) {
    return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  },
  /// Tears the edges of a box `w` by `h`.
  tear(el, w, h, seed = 1, amp = 7) {
    const r = Ink.dice(seed), p = [], n = l => Math.max(3, Math.round(l / 17)), j = () => (r() * r() * 1.4) * amp
    for (let i = 0, k = n(w); i < k; i++) p.push([w * i / k, j()])
    for (let i = 0, k = n(h); i < k; i++) p.push([w - j(), h * i / k])
    for (let i = 0, k = n(w); i < k; i++) p.push([w * (1 - i / k), h - j()])
    for (let i = 0, k = n(h); i < k; i++) p.push([j(), h * (1 - i / k)])
    el.style.clipPath = "polygon(" + p.map(([x, y]) => x.toFixed(1) + "px " + y.toFixed(1) + "px").join(",") + ")"
  },
  /// There on the frame of the hit, large, and settled a few frames later.
  slam(tl, el, at, from = 1.3, seconds = 0.14) {
    tl.fromTo(el, { scale: from }, { scale: 1, duration: seconds, ease: "power4.out", immediateRender: false }, at)
  },
  /// The frame takes the blow.
  shake(tl, el, at, px = 14) {
    const r = Ink.dice(Math.round(at * 1000) + 7)
    for (let k = 0; k < 6; k++) tl.set(el, { x: (r() - 0.5) * 2 * px * (1 - k / 6), y: (r() - 0.5) * 2 * px * (1 - k / 6) }, at + k / 30)
    tl.set(el, { x: 0, y: 0 }, at + 0.2)
  },
  /// Calls `draw(t)` at every seek.
  run(tl, seconds, draw) {
    const at = { t: 0 }
    tl.fromTo(at, { t: 0 }, { t: seconds, duration: seconds, ease: "none", onUpdate: () => draw(at.t) }, 0)
    draw(0)
  },
  /// How many of `keys` were pressed by `t`.
  pressed: (keys, t) => keys.filter(k => k <= t + 1e-4).length,
  /// An old sheet of paper: it yellows in dots, from the corners in.
  sheet(canvas, seed = 3) {
    const c = canvas.getContext("2d"), { width: w, height: h } = canvas, r = Ink.dice(seed), n = Array.from({ length: 4096 }, r)
    c.fillStyle = "#f4f1ec"; c.fillRect(0, 0, w, h)
    Ink.dots(c, [0, 0, w, h], 8, (x, y) => {
      const e = Math.min(x, w - x, y, h - y), k = Math.max(0, Math.min(63, Math.round(x / 8))) * 64 + Math.max(0, Math.min(63, Math.round(y / 8)))
      return [0.75 * Ink.clamp(1 - e / 110) * (0.35 + 0.65 * n[k]), "#b9aea2"]
    })
  },
  /// Every time in the film, in seconds: the same file the score is made from.
  CUES: {"crack": 1.0,"old": 2.0,"wrong_answers": 3.0,"slice": 3.5,"question": "can I delete the old checkout now?","question_keys": [4.5,4.54,4.58,4.619,4.66,4.694,4.735,4.756,4.802,4.849,4.882,4.924,4.947,4.992,5.026,5.069,5.107,5.135,5.176,5.216,5.265,5.3,5.327,5.377,5.402,5.449,5.478,5.513,5.568,5.593,5.631,5.683,5.719,5.75],"answer": 6.0,"wrong": 8.0,"fixes": 10.0,"memory": 11.0,"ask": "what is out of date?","ask_keys": [12.25,12.304,12.385,12.433,12.497,12.544,12.627,12.679,12.748,12.807,12.849,12.912,12.966,13.026,13.084,13.152,13.222,13.264,13.345,13.4],"send": 13.5,"moves": 14.0,"moves_line": 14.5,"choices": [16.5,16.75,17.0],"click": 17.5,"split": 18.0,"code_keys": [18.125,18.2,18.276,18.344,18.435,18.503,18.575,18.656,18.73,18.959,19.025,19.089,19.18,19.249,19.328,19.39,19.474,19.707,19.784,19.858,19.932,20.001,20.087,20.16,20.385,20.448,20.518,20.596,20.68,20.751,20.823],"keep_working": 21.0,"tested": 22.0,"marks_old": [23.0,23.5,24.0],"marks_new": [25.0,25.5,26.0],"three": 28.0,"worse": 30.0,"lost": 31.0,"held": 32.0,"undo": 34.0,"words": [36.0,36.25,36.5,36.75,37.0,37.25],"one_box": 37.5,"land": 38.5,"url": 40.0,"blood": 41.0,"silence": [[3.72,3.98,0.15],[8.35,9.3,0.25],[21.35,21.99,0.25],[27.76,27.99,0.0],[32.4,33.98,0.3],[37.75,38.0,0.2]]},
}
