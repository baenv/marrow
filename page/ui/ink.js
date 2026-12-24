// Draws the canvas strokes, which ui.web's 2D fallback leaves out. From `createInkPainter` in
// site/Ui.tsx of github.com/anomalyco/blood (MIT). Only horizontal strokes are needed here.
import { STRIDE, CLIP, NO_CLIP } from './abi.js'
import { decodeHalf } from './render.js'

const byte = c => Math.min(255, Math.max(0, Math.round(255 * (c < 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))))
const CAP_DASH = 16
const css = new Map()

function colour(k0, k1) {
  const key = k0 + ':' + k1
  let c = css.get(key)
  if (!c) {
    const a = decodeHalf(k1 >>> 16)
    c = a > 0 ? `rgba(${byte(decodeHalf(k0 & 0xffff) / a)},${byte(decodeHalf(k0 >>> 16) / a)},${byte(decodeHalf(k1 & 0xffff) / a)},${Math.min(1, a)})` : 'transparent'
    css.set(key, c)
  }
  return c
}

// The type is on this canvas already, so ink goes in behind it, last stroke first.
export function drawInk(ctx, frame, scale) {
  const { strokes, strokeCount, clips, clipCount } = frame
  if (!strokes || !strokeCount) return
  const dv = new DataView(strokes.buffer, strokes.byteOffset, strokeCount * STRIDE.stroke)
  const cv = clips && clipCount ? new DataView(clips.buffer, clips.byteOffset, clipCount * STRIDE.clip) : null
  let clip = NO_CLIP, ink = ''
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.save()
  const start = () => { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-over'; ink = '' }
  start()
  for (let i = strokeCount - 1; i >= 0; i--) {
    const p = i * STRIDE.stroke
    const half = dv.getFloat32(p + 24, true)
    if (!(half > 0)) continue
    const c = dv.getUint32(p + 48, true)
    if (c !== clip) {
      ctx.restore()
      ctx.save()
      start()
      clip = c
      if (cv && c !== NO_CLIP && c < clipCount) {
        const at = c * STRIDE.clip + CLIP.rect
        ctx.beginPath()
        ctx.rect(cv.getFloat32(at, true), cv.getFloat32(at + 4, true), cv.getFloat32(at + 8, true), cv.getFloat32(at + 12, true))
        ctx.clip()
      }
    }
    const next = colour(dv.getUint32(p + 40, true), dv.getUint32(p + 44, true))
    if (next !== ink) ctx.fillStyle = ink = next
    const x0 = dv.getFloat32(p, true), y = dv.getFloat32(p + 4, true), x1 = dv.getFloat32(p + 16, true)
    // marrow: a dashed stroke is a row of dots, each `on` long and `period` from the next.
    const period = dv.getUint32(p + 56, true) & CAP_DASH ? decodeHalf(dv.getUint16(p + 38, true)) : 0
    if (!period) { ctx.fillRect(Math.min(x0, x1), y - half, Math.abs(x1 - x0), half * 2); continue }
    const on = dv.getUint32(p + 52, true) / 255 * period
    for (let x = x0; x < x1 - 0.01; x += period) ctx.fillRect(x, y - half, on, half * 2)
  }
  ctx.restore()
}
