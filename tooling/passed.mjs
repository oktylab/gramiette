import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ROOT } from './root.mjs'

const NOTE = path.join(ROOT, 'node_modules/.cache/passed-check')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Another word for every other state of the files, those not yet in git included.
export function stateOfFiles() {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard']
  const files = execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0')
  const hash = createHash('sha1')
  for (const file of new Set(files)) {
    const stat = file && statSync(path.join(ROOT, file), { throwIfNoEntry: false })
    if (stat) hash.update(`${file} ${stat.size} ${stat.mtimeMs}\n`)
  }
  return hash.digest('hex')
}

export const hasPassed = (state) => existsSync(NOTE) && readFileSync(NOTE, 'utf8') === state

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function notePassed(state) {
  mkdirSync(path.dirname(NOTE), { recursive: true })
  writeFileSync(NOTE, state)
}
