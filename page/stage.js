// The intro page around marrow's stage: tabs, the time line, the words said, and the table of verdicts.
// marrow draws the stage and works out every verdict. This file asks it, and writes down what it says.
import { running } from './ui/host.js'
import { EV } from './ui/abi.js'

const $ = id => document.getElementById(id)
const stage = $('surface'), time = $('time'), rest = $('rest')
const host = await running
if (!host?.ui) throw Error('marrow did not start')
const { exports: e, handle } = host.ui
const NOW = 720, KNOCK = 126
const WANT = { hold: 5, free: 6, sleep: 7, wake: 8 }

const text = new TextDecoder()
function hear(name, room) {
  const at = e.blood_alloc(room, 16) >>> 0
  const n = e[name](handle, at, room) >>> 0
  const said = n > room ? null : text.decode(new Uint8Array(e.memory.buffer, at, n))
  e.blood_free(at, room)
  return said ?? hear(name, n)
}
const knock = () => { host.send(EV.key, 0, KNOCK); show() }
const ask = (what, arg = 0) => { e.ask_stage(handle, what, arg); knock() }
function find(words) {
  const b = new TextEncoder().encode(words), at = e.blood_alloc(b.length || 1, 16) >>> 0
  new Uint8Array(e.memory.buffer, at, b.length).set(b)
  e.find_stage(handle, at, b.length)
  e.blood_free(at, b.length || 1)
  knock()
}

// Tabs, for both places that have them.
function tabs(box, names, pick) {
  const all = names.map((name, i) => {
    const b = document.createElement('button')
    b.role = 'tab'
    b.innerHTML = name
    b.onclick = () => choose(i)
    box.append(b)
    return b
  })
  const mark = i => {
    all.forEach((b, k) => { b.ariaSelected = String(k == i); b.tabIndex = k == i ? 0 : -1 })
    box.scrollTo({ left: all[i].offsetLeft - 40, behavior: 'smooth' })
  }
  function choose(i) {
    mark(i)
    pick(i)
  }
  box.onkeydown = ev => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]
    if (!step) return
    ev.preventDefault()
    const i = (all.indexOf(document.activeElement) + step + all.length) % all.length
    choose(i)
    all[i].focus()
  }
  return { choose, mark }
}

const press = matchMedia('(pointer:coarse)').matches ? 'tap' : 'click'
const SCENES = [
  ['the month', `every line is a note, from where it was saved to what became of it. <span class="do">drag the red line to go back. ${press} a note to open it.</span>`],
  ['every note', `one project, four days a step. red: Claude used it. grey: it didn't. <span class="do">${press} a note to open it.</span>`],
  ['needs care', 'only the notes to fix or check. <span class="do">start here on your own Mac.</span>'],
  ['one note', 'two notes say nearly the same. <span class="do">read the verdict, then what the note says.</span>'],
  ['search', 'letters may be missing. <label class="do">type here<input id="query" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search the notes"></label>'],
]
let scene = 0, typing = 0
const places = tabs($('places'), SCENES.map(s => s[0]), i => { set(i); ask(i); if (i == 4) type('dshbrd') })
function set(i) {
  clearTimeout(typing)
  scene = i
  stage.dataset.scene = i
  $('prompt').innerHTML = SCENES[i][1]
  const q = $('query')
  if (q) q.oninput = () => { clearTimeout(typing); typing = setTimeout(() => find(q.value), 160) }
}
/// Types by itself once, and stops when you do.
function type(words) {
  const q = $('query')
  if (host.still) { q.value = words; return find(words) }
  const next = () => {
    if (q.value.length == words.length) return find(words)
    q.value += words[q.value.length]
    typing = setTimeout(next, 130)
  }
  typing = setTimeout(next, 500)
}

// The time line. Held while you drag; let go and the month plays on from there.
let held = false, asleep = false
time.oninput = () => { held = true; if (scene) { set(0); places.mark(0) } ask(WANT.hold, +time.value) }
time.onchange = () => { held = false; ask(WANT.free, +time.value) }
$('again').onclick = () => places.choose(0)
rest.onclick = () => { asleep = !asleep; ask(asleep ? WANT.sleep : WANT.wake) }

let before = ''
function show() {
  const now = hear('tell_stage', 2048)
  if (now == before) return
  before = now
  const [, open, frame, day, uses, shown, note, asked, answer] = now.split('\t')
  const f = Math.min(+frame, NOW)
  if (!held) time.value = f
  time.setAttribute('aria-valuetext', day)
  $('when').textContent = `${day}, ${uses} uses`
  stage.toggleAttribute('data-open', open != '')
  stage.style.setProperty('--rows', shown)
  $('from').textContent = note
  $('asked').textContent = asked
  $('answer').replaceChildren(...answer.split('`').map((w, i) => { const c = document.createElement(i % 2 ? 'code' : 'span'); c.textContent = w; return c }))
}
stage.addEventListener('pointerup', () => { if (asleep) { asleep = false; label() } })
const label = () => { rest.ariaPressed = String(asleep); rest.textContent = asleep ? 'go on' : 'pause' }
for (const b of [rest, $('again'), $('places'), time]) b.addEventListener('click', () => { if (b != rest) asleep = false; label() })

// Look at it a few times a second, and let it sleep when it is off the screen.
let seen = true, ticks = 0
const watch = () => { if (seen) { if (++ticks % 4 == 0) show(); requestAnimationFrame(watch) } }
new IntersectionObserver(([at]) => {
  if (at.isIntersecting == seen) return
  seen = at.isIntersecting
  if (!asleep) ask(seen ? WANT.wake : WANT.sleep)
  if (seen) watch()
}).observe(stage)

// The verdicts, worked out by core/judge.blood.
const rows = hear('tell_verdicts', 8192).trim().split('\n').map(l => l.split('\t'))
const most = Math.max(...rows.map(r => +r[2]))
const GROUPS = [['needs care', r => r[3] == 'fix' || r[3] == 'check'], ['keep', r => r[3] == 'keep'], ['gone', r => r[3] == 'gone']]
const cell = (cls, words) => { const s = document.createElement('span'); s.className = cls; s.textContent = words; return s }
tabs($('kinds'), GROUPS.map(([name, has]) => `${name} <small>[${rows.filter(has).length}]</small>`), i => {
  const cap = document.createElement('div')
  cap.className = 'row cap'
  cap.append(...['note', 'used', '', 'verdict', 'why'].map(w => cell('', w)))
  $('rows').replaceChildren(cap, ...rows.filter(GROUPS[i][1]).map(([, name, uses, verdict, why]) => {
    const r = document.createElement('div'), bar = cell('track', ''), v = document.createElement('span')
    r.className = 'row'
    bar.style.setProperty('--w', `${100 * uses / most}%`)
    v.append(cell(verdict == 'fix' ? 'stamp' : verdict, verdict))
    r.append(cell('', name), bar, cell(uses == '0' ? 'zero' : '', `${uses}×`), v, cell('why', why))
    return r
  }))
}).choose(0)

// The ink in the bars: a printed screen, thinner in places.
{
  const c = document.createElement('canvas'), w = c.width = 150, h = c.height = 16, g = c.getContext('2d')
  const noise = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s) }
  const soft = x => { const i = Math.floor(x), t = x - i; return noise(i) * (1 - t) + noise(i + 1) * t }
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const wear = soft(x / 9 + y * 3.1) * 0.6 + noise(x * 31 + y * 7) * 0.4
    g.fillStyle = wear > 0.86 ? '#0a0a0a' : wear > 0.7 ? '#a31429' : wear < 0.12 ? '#f54860' : '#dc1f3a'
    g.fillRect(x, y, 2, 2)
  }
  document.documentElement.style.setProperty('--print', `url(${c.toDataURL()})`)
}

const film = $('film'), video = film.querySelector('video')
for (const a of document.querySelectorAll('[data-film]')) a.onclick = ev => { ev.preventDefault(); film.showModal(); video.play() }
film.onclose = () => video.pause()

// The demo runs while it is in view. Without motion it waits for a click.
const demo = $('demo'), cut = matchMedia('(max-width: 860px)').matches ? 'ask-narrow' : 'ask'
demo.poster = cut + '.jpg'
demo.src = cut + '.mp4'
if (matchMedia('(prefers-reduced-motion: reduce)').matches) demo.controls = true
else new IntersectionObserver(([seen]) => seen.isIntersecting ? demo.play().catch(() => { demo.controls = true }) : demo.pause(), { threshold: 0.3 }).observe(demo)

host.still = matchMedia('(prefers-reduced-motion: reduce)').matches
if (host.still) $('again').hidden = rest.hidden = true
places.mark(0)
set(0)
if (!host.still) ask(0)
show()
watch()
