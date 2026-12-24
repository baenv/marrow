// Writes the set to disk: svg, png at 128 and 512, and a gif that beats and bleeds, 128 square for a chat's own emoji.
// usage: node page/hemoji/export.mjs <out folder>. Needs ffmpeg.
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import path from 'node:path'
import cuts from './cuts.mjs'
import { icons, fromApp } from './icons.js'
import { svg, pixels } from './print.js'

const out = process.argv[2], FRAMES = 25
for (const d of ['svg', 'png', 'png-512', 'gif']) mkdirSync(path.join(out, d), { recursive: true })

const ffmpeg = (size, frames, ...how) => new Promise((ok, no) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${size}x${size}`, '-r', '12.5', '-i', '-', ...how], { stdio: ['pipe', 'inherit', 'inherit'] })
  p.on('error', no).on('close', code => code ? no(Error(`ffmpeg ${how.at(-1)}: ${code}`)) : ok())
  p.stdin.end(Buffer.concat(frames.map(f => Buffer.from(f.buffer))))
})

const left = [...icons, ...fromApp(cuts)], names = left.map(i => i.name)
if (new Set(names).size != names.length) throw Error('two icons share a name')
await Promise.all(Array.from({ length: availableParallelism() }, async () => {
  for (let icon; icon = left.shift();) {
    const to = (dir, end) => path.join(out, dir, `${icon.name}.${end}`)
    writeFileSync(to('svg', 'svg'), svg(icon))
    await ffmpeg(128, [pixels(icon, 128)], '-frames:v', '1', to('png', 'png'))
    await ffmpeg(512, [pixels(icon, 512)], '-frames:v', '1', to('png-512', 'png'))
    await ffmpeg(128, Array.from({ length: FRAMES }, (_, k) => pixels(icon, 128, k / FRAMES)),
      '-filter_complex', 'split[a][b];[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse=dither=none', '-loop', '0', to('gif', 'gif'))
  }
}))
console.log(names.length, 'icons in', out)
