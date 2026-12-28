import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { ROOT } from './root.mjs'

const FOR_AGENT = 2

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Files come as arguments, or as Claude Code's description of an edit on stdin.
function editedFiles() {
  const named = process.argv.slice(2)
  if (named.length) return named
  return [JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path].filter(Boolean)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const run = (command, ...args) => {
  const bin = path.join(ROOT, 'node_modules/.bin', command)
  return spawnSync(bin, args, { cwd: ROOT, encoding: 'utf8' })
}

const files = editedFiles()
  .map((file) => path.relative(ROOT, path.resolve(file)))
  .filter((file) => !file.startsWith('..') && /\.(tsx?|mjs|css)$/.test(file) && existsSync(path.join(ROOT, file)))

if (files.length) {
  const code = files.filter((file) => !file.endsWith('.css'))
  const linted = code.length ? run('eslint', '--fix', '--no-warn-ignored', ...code) : { status: 0, stdout: '' }
  run('prettier', '--write', '--ignore-unknown', ...files)
  if (linted.status) {
    console.error(linted.stdout || linted.stderr)
    process.exitCode = FOR_AGENT
  }
}
