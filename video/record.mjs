// Films the web preview, which draws the same screens as the Mac app from made-up notes.
// A clock of our own steps the page: two app frames to a video frame, or `speed` of them, so that
// the heart on the Flow page beats with the score, every half bar.
// usage: node record.mjs <built preview folder> <chrome> <take>   (needs puppeteer-core and ffmpeg)
import puppeteer from 'puppeteer-core'
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import http from 'node:http'
import path from 'node:path'

const [site, chrome, take] = process.argv.slice(2)
const out = path.join(import.meta.dirname, 'assets/app')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.wasm': 'application/wasm' }
const server = http.createServer((q, r) => {
  const file = q.url.split('?')[0].replace(/\/$/, '/index.html')
  try { const body = readFileSync(path.join(site, file)); r.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }); r.end(body) }
  catch { r.writeHead(404); r.end() }
}).listen(0)

const browser = await puppeteer.launch({ executablePath: chrome })
const page = await browser.newPage()
const wait = ms => new Promise(r => setTimeout(r, ms))
const BAR = 37 // the preview's own notice, which the Mac app does not have
await page.setViewport({ width: 1280, height: 720 + BAR, deviceScaleFactor: { flow: 3, panel: 4, strip: 8, find: 10 }[take] })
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
await wait(1800)
const press = name => page.evaluate(n => [...document.querySelectorAll('#access button')].find(e => (e.getAttribute('aria-label') || e.textContent).startsWith(n)).click(), name)
const hold = async n => { await page.evaluate(n => { clearInterval(auto); step(n) }, n); await wait(60) }

/// Writes one film per box, all from the same moments.
async function film(boxes, seconds, act = {}, speed = 2) {
  let owed = 0
  const pipes = Object.entries(boxes).map(([name, [x, y, width, height]]) => ({ clip: { x, y: y + BAR, width, height }, ff: spawn('ffmpeg',
    ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-crf', '14', '-g', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(out, name + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] }) }))
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    if (act[i]) { await act[i](); await wait(20) }
    for (const p of pipes) { const png = await page.screenshot({ clip: p.clip, optimizeForSpeed: true }); if (!p.ff.stdin.write(png)) await new Promise(r => p.ff.stdin.once('drain', r)) }
    owed += speed
    await page.evaluate(n => step(n), Math.floor(owed)); owed -= Math.floor(owed)
  }
  await Promise.all(pipes.map(p => new Promise(r => { p.ff.on('close', r); p.ff.stdin.end() })))
}

if (take == 'flow') { await press('Flow'); await wait(2500); await hold(400); await film({ flow: [0, 0, 1280, 720] }, 7.2, {}, 2.076) }
if (take == 'panel') { await press('friday deploys'); await wait(1500); await hold(60); await film({ panel: [640, 0, 640, 360] }, 4) }
if (take == 'strip') { await press('use pnpm'); await wait(1500); await hold(60); await page.screenshot({ path: path.join(out, 'row.png'), clip: { x: 272, y: 100 + BAR, width: 600, height: 400 } }) }
if (take == 'find') {
  await page.evaluate(() => document.querySelector('#access input').focus()); await wait(600); await hold(60)
  const act = {}
  ;[5, 10, 14, 19, 24, 29].forEach((at, k) => { act[at] = () => page.keyboard.press('dshbrd'[k]) })
  await film({ field: [985, 15, 272, 44], found: [272, 140, 430, 160] }, 3.4, act)
}
await browser.close(); server.close()
