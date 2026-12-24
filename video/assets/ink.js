// Halftone ink: square dots on staggered rows, the way the app draws. A dot's size is a function of
// where it is and the time, so any frame can be drawn on its own.
window.Ink = {
  RED: "#dc1f3a", ROSE: "#ff9aa8", STAIN: "#3a0b13", GROUND: "#0a0a0a", DRY: "#5c5c5c",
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
  /// The stain in a corner, as on the app's own pages.
  stain(ctx, cx, cy, rx, ry) {
    Ink.dots(ctx, [0, 0, 1920, 1080], 16, (x, y) => [0.8 * Math.sqrt(Ink.clamp(1 - Math.hypot((x - cx) / rx, (y - cy) / ry))), Ink.STAIN])
  },
  /// Dots that grow until they cover the frame, spreading from a point. `p` runs 0 to 1.
  flood(ctx, p, color, cx = 960, cy = 540) {
    if (p <= 0) return
    if (p >= 1) { ctx.fillStyle = color; ctx.fillRect(0, 0, 1920, 1080); return }
    Ink.dots(ctx, [0, 0, 1920, 1080], 40, (x, y) => [1.05 * Ink.clamp(p * 2 - Math.hypot(x - cx, y - cy) / 1110), color])
  },
  /// Ground-colored dots that eat the ink under them. `p` runs 0 to 1, left to right; some ink stays.
  dry(ctx, box, p, most = 0.86) {
    if (p <= 0) return
    Ink.dots(ctx, box, 12, x => [most * Ink.clamp(p * 1.6 - 0.6 * (x - box[0]) / box[2]), Ink.GROUND])
  },
  /// Runs `draw(t)` on a canvas at every seek of a timeline.
  paint(tl, canvas, seconds, draw) {
    const ctx = canvas.getContext("2d"), at = { t: 0 }
    const go = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); draw(ctx, at.t) }
    tl.fromTo(at, { t: 0 }, { t: seconds, duration: seconds, ease: "none", onUpdate: go }, 0)
    go()
  },
  /// A word that stands up from its baseline.
  stand(tl, el, at, seconds = 0.23) {
    tl.fromTo(el, { scaleY: 0 }, { scaleY: 1, duration: seconds, ease: "power4.out" }, at)
  },
}
