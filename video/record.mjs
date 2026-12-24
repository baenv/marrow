// Films the web preview, which draws the same screens as the Mac app, from made-up notes. The lines Claude
// says are written here; the drawing, the progress and the clicks are the app's own.
// A clock of our own steps the page once for each frame of film, so what happens lands on the times in cues.json.
// usage: node record.mjs <built preview folder> <chrome> <take>...   (needs ffmpeg, and puppeteer-core in MODULES or here)
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import http from 'node:http'
import path from 'node:path'

const [site, chrome, ...takes] = process.argv.slice(2)
const puppeteer = createRequire(process.env.MODULES ?? import.meta.url)('puppeteer-core')
const cues = JSON.parse(readFileSync(path.join(import.meta.dirname, 'cues.json')))
const FPS = 60, BAR = 37 // the preview's own notice, which the Mac app does not have
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(readFileSync(path.join(site, 'app.html'))) }).listen(0)
const browser = await puppeteer.launch({ executablePath: chrome })

async function open(width, height, scale) {
  const page = await browser.newPage()
  await page.setViewport({ width, height: height + BAR, deviceScaleFactor: scale })
  await page.evaluateOnNewDocument(() => {
    let frames = [], timers = [], now = 0, id = 1e6
    const every = setInterval
    performance.now = () => now
    window.requestAnimationFrame = f => { frames.push([++id, f]); return id }
    window.cancelAnimationFrame = i => { frames = frames.filter(x => x[0] != i) }
    window.setTimeout = (f, d = 0, ...a) => { timers.push([++id, () => f(...a), now + d]); return id }
    window.clearTimeout = i => { timers = timers.filter(x => x[0] != i) }
    window.step = n => { for (let i = 0; i < n; i++) {
      now += 1000 / 60
      const f = frames, due = timers.filter(x => x[2] <= now)
      frames = []; timers = timers.filter(x => x[2] > now)
      for (const x of due) x[1]()
      for (const x of f) x[1](now)
    } }
    window.auto = every(() => step(1), 4)
  })
  await page.goto('http://localhost:' + server.address().port + '/app.html')
  await new Promise(r => setTimeout(r, 1800))
  await page.evaluate(() => {
    clearInterval(auto)
    // web.blood, play_stage: 1 types, 2 sends, 4 starts, 5 a step, 6 a step of the test, 7 words, 8 the test, 9 changed, 10 ends
    window.play = (...lines) => {
      const { exports: e, handle } = marrow.ui ?? marrow
      for (const [what, words = ''] of lines) {
        const b = new TextEncoder().encode(words), at = e.blood_alloc(b.length || 1, 16) >>> 0
        new Uint8Array(e.memory.buffer, at, b.length).set(b)
        if (!e.play_stage(handle, what, at, b.length)) throw Error('refused ' + what + words)
        e.blood_free(at, b.length || 1)
      }
      marrow.send(7, 0, 126); step(1)
    }
  })
  const play = (...l) => page.evaluate((...l) => play(...l), ...l), step = n => page.evaluate(n => step(n), n)
  const over = (x, y) => page.mouse.move(x, y + BAR)
  await play([0]); await step(150)
  return { page, play, step, over, press: async () => { await page.mouse.down(); await step(1); await page.mouse.up() } }
}

/// Films `seconds` of the page. `acts` are [second, what to do].
async function film(name, s, [x, y, width, height], seconds, acts) {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '13', '-g', '15',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', path.join(import.meta.dirname, 'assets/app', name + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] })
  const left = acts.toSorted((a, b) => a[0] - b[0])
  for (let i = 0; i < Math.round(seconds * FPS); i++) {
    while (left.length && left[0][0] <= i / FPS + 1e-6) await left.shift()[1]()
    const jpg = await s.page.screenshot({ type: 'jpeg', quality: 98, optimizeForSpeed: true, clip: { x, y: y + BAR, width, height } })
    if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r))
    await s.step(1)
  }
  await new Promise(r => { ff.on('close', r); ff.stdin.end() })
  console.log(name)
}

const TAKES = {
  /// 12 to 18 s: you ask, the page moves, Claude asks back, you click.
  async ask() {
    const s = await open(960, 800, 3), at = t => t - 12
    await s.play([1, ' ']); await s.play([1, '']); await s.step(5)
    await film('ask', s, [0, 0, 960, 800], 6, [
      ...cues.ask_keys.map((t, k) => [at(t), () => s.play([1, cues.ask.slice(0, k + 1)])]),
      [at(cues.send), async () => { await s.play([2]); await s.play([4], [5, 'reading the notes']) }],
      [at(cues.moves), () => s.play([7, '[[project shop]]\n[[tab care]]\nFive notes need a look. The checkout note is wrong: the flag is on for every shop.'])],
      [at(15.9), () => s.play([7, '[[ask What should I do with it? | correct it | delete it | leave it]]'], [10])],
      ...cues.choices.map((t, k) => [at(t), () => s.over(400, 703 + 28 * k)]),
      [at(17.3), () => s.over(360, 703)],
      [at(cues.click), () => s.press()],
    ])
  },
  /// 18 to 22 s: the narrow window, at work.
  async work() {
    const s = await open(400, 640, 4), at = t => t - 18
    await s.play([1, 'correct it']); await s.play([2]); await s.play([4], [5, 'reading checkout_launch.md']); await s.step(40)
    await film('work', s, [0, 0, 400, 640], 4, [
      [at(18.7), () => s.play([5, 'reading flags.ts'])], [at(19.4), () => s.play([5, 'changing checkout_launch.md'])],
      [at(20.1), () => s.play([6, 'writing test questions'])], [at(20.8), () => s.play([6, 'asking with the old notes'])],
    ])
  },
  /// 30 to 34 s: a fix that loses a right answer.
  async held() {
    const s = await open(960, 800, 3), at = t => t - 30
    await s.play([1, 'make the checkout note shorter']); await s.play([2]); await s.play([4], [5, 'changing checkout_launch.md']); await s.step(60)
    await s.play([6, 'asking with the old notes, and with the new']); await s.step(90); await s.play([6, 'grading the answers']); await s.step(110)
    await film('held', s, [272, 480, 688, 320], 4, [
      [at(30.25), () => s.play([8, 'held'], [10])],
    ])
  },
}
await Promise.all(takes.map(t => TAKES[t]()))
await browser.close(); server.close()
