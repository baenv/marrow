// Puts each page, its modules, its type and the wasm in one html file, so it opens from disk and moves as one piece.
// usage: node page/bundle.mjs <marrow.wasm> <out folder>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import path from 'node:path'
import cuts from './hemoji/cuts.mjs'

const [wasm, out] = process.argv.slice(2)
const here = import.meta.dirname
const read = f => readFileSync(path.join(here, f), 'utf8')
const data = (type, body) => `data:${type};base64,${Buffer.from(body).toString('base64')}`

// A module in a data: URL can't import its neighbours by path, so every one gets a name in an import map.
const bare = s => s.replace(/(from |import |import\()'\.\.?\/(?:(?:ui|hemoji)\/)?([\w-]+)\.js'/g, "$1'$2'")
const modules = { wasm: `export default "${gzipSync(readFileSync(wasm), { level: 9 }).toString('base64')}"` }
for (const f of readdirSync(path.join(here, 'ui'))) if (f.endsWith('.js')) modules[f.slice(0, -3)] = bare(read('ui/' + f))
for (const f of ['blood', 'bleed', 'scenes', 'stage']) modules[f] = bare(read(f + '.js'))
const hemoji = { cuts: `export default ${JSON.stringify(cuts)}` }
for (const f of ['icons', 'heart', 'print']) hemoji[f] = bare(read(`hemoji/${f}.js`))

for (const page of ['index.html', 'app.html', 'hemoji.html']) {
  const wanted = page == 'hemoji.html' ? Object.entries(hemoji) : Object.entries(modules).filter(([name]) => !['blood', 'bleed', 'scenes', 'stage'].includes(name) || page == 'index.html')
  const map = JSON.stringify({ imports: Object.fromEntries(wanted.map(([k, v]) => [k, data('text/javascript', v)])) })
  const html = bare(read(page))
    .replace(/url\((fonts\/[\w-]+\.ttf)\)/g, (_, f) => `url(${data('font/ttf', readFileSync(path.join(here, f)))})`)
    .replace('LOGO_URL', data('image/svg+xml', read('../docs/logo.svg')))
    .replace('<script type="module">', () => `<script type="importmap">${map}</script>\n<script type="module">`)
  writeFileSync(path.join(out, page), html)
}
