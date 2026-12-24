// Reads the app's icons out of view/icon.blood, so there is one copy of each.
import { readFileSync } from 'node:fs'
import path from 'node:path'

const src = readFileSync(path.join(import.meta.dirname, '../../view/icon.blood'), 'utf8')
export default Object.fromEntries([...src.matchAll(/^ +\.(\w+) => "([.#]{169})"$/gm)].map(m => [m[1], m[2]]))
