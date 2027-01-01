import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { REPORT } from '../config/report'
import type { Changed } from './keptPages'
import { elementAt } from './pageLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Change {
  element: string
  was: string[]
  is: string[]
  names: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Hunk {
  page: Changed
  was: string[]
  is: string[]
  wasAt: number
  isAt: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pageChanges(pages: Changed[]): Change[] {
  const changes = new Map<string, Change>()
  for (const hunk of hunksOf(pages).flatMap(lineByLine)) {
    const { page, was, is } = hunk
    const key = kindOf(was, is)
    const known = changes.get(key) ?? { element: elementOf(hunk), was, is, names: [] }
    if (!known.names.includes(page.name)) known.names.push(page.name)
    changes.set(key, known)
  }
  return [...changes.values()].sort((a, b) => b.names.length - a.names.length)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOf(was: string[], is: string[]): string {
  const [old, now] = [wordsOfTag(was), wordsOfTag(is)]
  const [lost, came] = [
    old.words.filter((one) => !now.words.includes(one)),
    now.words.filter((one) => !old.words.includes(one)),
  ]
  const isOfTag = old.rest === now.rest && lost.length + came.length > 0
  return isOfTag ? `${lost.join(' ')} > ${came.join(' ')}` : [...was, '', ...is].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordsOfTag(lines: string[]): { words: string[]; rest: string } {
  const [line = ''] = lines
  const tag = lines.length === 1 ? (/^<[^>]*>/.exec(line)?.[0] ?? '') : ''
  return { words: tag.split(/[\s"<>]+/).filter(Boolean), rest: tag ? line.slice(tag.length) : lines.join('\n') }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hunksOf(pages: Changed[]): Hunk[] {
  const lines = differenceOf(pages).split('\n')
  const hunks: Hunk[] = []
  let page: Changed | undefined
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    if (line.startsWith('diff ')) page = pages[Number(line.split('/').at(-1))]
    const [, wasAt, lost = '1', isAt, came = '1'] = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line) ?? []
    if (!page || !wasAt) continue
    const middle = i + 1 + Number(lost)
    const was = lines.slice(i + 1, middle).map((one) => one.slice(1))
    const is = lines.slice(middle, middle + Number(came)).map((one) => one.slice(1))
    hunks.push({ page, was, is, wasAt: Number(wasAt) - 1, isAt: Number(isAt) - 1 })
    i = middle + Number(came) - 1
  }
  return hunks
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function differenceOf(pages: Changed[]): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'gramiette-pages-'))
  try {
    for (const side of ['was', 'is'] as const) {
      mkdirSync(path.join(folder, side))
      for (const [i, page] of pages.entries()) writeFileSync(path.join(folder, side, String(i)), page[side] ?? page.is)
    }
    const args = ['diff', '--no-index', '--no-color', '--no-ext-diff', '--histogram', '-U0', 'was', 'is']
    const env = { ...process.env }
    for (const name of Object.keys(env)) if (name.startsWith('GIT_')) Reflect.deleteProperty(env, name)
    const { stdout, stderr, status } = spawnSync('git', args, {
      cwd: folder,
      env,
      encoding: 'utf8',
      maxBuffer: 1024 ** 3,
    })
    if (status !== 0 && status !== 1) throw new Error(`git diff: ${stderr}`)
    return stdout
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const lineByLine = (hunk: Hunk): Hunk[] =>
  hunk.was.length === hunk.is.length
    ? hunk.was.map((line, i) => ({
        ...hunk,
        was: [line],
        is: hunk.is.slice(i, i + 1),
        wasAt: hunk.wasAt + i,
        isAt: hunk.isAt + i,
      }))
    : [hunk]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function elementOf({ page, is, wasAt, isAt }: Hunk): string {
  const [text, at] = is.length ? [page.is, isAt] : [page.was ?? '', wasAt]
  return elementAt(text.split('\n'), at, REPORT.ancestors)
}
