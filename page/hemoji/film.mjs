// Films the set for a post: the name over four pages of icons, two seconds each, and a still of the first for link previews.
// usage: node page/hemoji/film.mjs <out folder>. Needs ffmpeg.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { icons, letters } from './icons.js'
import { pixels } from './print.js'

const W = 1280, H = 720, FRAMES = 25, SIZE = 144, ACROSS = 8
const PAGES = [
  'real-heart joy this-is-fine moai stonks sob skull press-f deal-with-it rage much-wow heart-eyes pumpkin clown nerd fire pop-cat scream facepalm rubber-duck poop alien thumbs-up mind-blown',
  'crying-cat rofl devil cowboy melting not-found eyes bomb unicorn frog dino siren hundred pray clap horns coffin bat fangs syringe brain bloodshot handprint blood-bag',
  'rip pleading vomit money-face galaxy-brain big-grin side-eye thinking zombie ninja snake pig tea red-flag cap nails crown gem party beer pizza peach rose cake',
  'bug terminal branch rocket robot ghost coffee gear snowman christmas-tree gift trophy camera alarm warning dice gamepad cat spider car house target soccer broken-heart',
].map(names => names.split(' ').map(name => icons.find(i => i.name == name) ?? (() => { throw Error('no icon ' + name) })()))

function frame(page, k) {
  const out = Buffer.alloc(W * H * 3, 10)
  const put = (icon, left, top) => {
    const from = pixels(icon, SIZE, ((k + icon.name.length * 3) % FRAMES) / FRAMES)
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const at = (y * SIZE + x) * 4
      if (from[at + 3]) out.set(from.subarray(at, at + 3), ((top + y) * W + left + x) * 3)
    }
  }
  letters.forEach((l, i) => put(l, (W - 6 * 150) / 2 + 3 + i * 150, 34))
  page.forEach((icon, i) => put(icon, 36 + i % ACROSS * 152, 214 + Math.floor(i / ACROSS) * 162))
  return out
}
function ffmpeg(input, ...how) {
  const done = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '12.5', '-i', '-', ...how], { input, stdio: ['pipe', 'inherit', 'inherit'] })
  if (done.status) throw Error('ffmpeg failed')
}

const out = process.argv[2]
ffmpeg(Buffer.concat(PAGES.flatMap(p => Array.from({ length: FRAMES }, (_, k) => frame(p, k)))),
  '-r', '25', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, 'hemoji.mp4'))
ffmpeg(frame(PAGES[0], 0), '-frames:v', '1', path.join(out, 'card.png'))
