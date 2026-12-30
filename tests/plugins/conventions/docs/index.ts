import { execFileSync } from 'node:child_process'
import { exists } from '../tree'
import { agentsProblems } from './agents'
import { decisionProblems, numberOf } from './decisions'
import { guideProblems } from './guides'
import { archiveProblems, planProblems } from './plans'
import { checkProblems } from './checks'
import { orderedBy, pointerProblems, pointersIn } from './pointers'
import { type Doc, docOf } from './text'
import { wordProblems } from './words'

export const guide = 'docs/guides/docs.md'

export const rules = [
  'Place: docs/ holds guides/, decisions/, active/ and archive/, each file in lowercase-words.md',
  'Guides: sections that open with the files their facts come from, then numbered rules, each with one Do and one Why',
  'Checks: every convention and every lint rule of our own is named in a guide',
  'AGENTS.md: a title and one table of what to read and when; what .claude/rules/ points to does not stand there',
  'Pointers: a file of .claude/rules/ gives one order that names its guide and each of its folders',
  'Decisions: numbered, dated, with a status, and replaced by a new one instead of rewritten',
  'Plans: tasks with an outcome, what to learn and what was found; a finished one goes to docs/archive/',
  'Words: no path, no command and no name of the code that is not there',
]

const PLACE = /^docs\/(guides|decisions|active|archive)\/[a-z0-9]+(-[a-z0-9]+)*\.md$/

const OF_FOLDER: Record<string, (root: string, doc: Doc, numbers: ReadonlySet<string>) => string[]> = {
  guides: guideProblems,
  decisions: (_, doc, numbers) => decisionProblems(doc, numbers),
  active: (_, doc) => planProblems(doc),
  archive: (_, doc) => archiveProblems(doc),
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = filesOf(root, 'docs')
  const stray = files.filter((file) => !PLACE.test(file))
  const docs = files.filter((file) => PLACE.test(file)).map((file) => docOf(root, file))
  const agents = docOf(root, 'AGENTS.md')
  const followed = [agents, ...docs.filter(({ file }) => folderOf(file) !== 'archive')]
  const pointers = pointersIn(root)
  const numbers = new Set(files.map(numberOf))
  return [
    ...stray.map(
      (file) => `${file}: docs/ holds guides/, decisions/, active/ and archive/, each file in lowercase-words.md`,
    ),
    ...agentsProblems(root, agents, wantedIn(files), orderedBy(pointers)),
    ...docs.flatMap((doc) => [...untitled(doc), ...(OF_FOLDER[folderOf(doc.file)]?.(root, doc, numbers) ?? [])]),
    ...pointerProblems(root, pointers),
    ...checkProblems(
      root,
      docs.filter(({ file }) => folderOf(file) === 'guides'),
    ),
    ...wordProblems(root, followed),
    ...toArchive([agents, ...docs.filter(({ file }) => /\/(guides|active)\//.test(file))]),
    ...pointers.filter(({ order }) => order.includes('docs/archive')).map(({ file }) => `${file}: ${FROZEN}`),
  ]
}

const FROZEN = 'points into docs/archive/: a finished plan is no instruction'

const folderOf = (file: string): string => file.split('/').at(1) ?? ''

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function filesOf(root: string, folder: string): string[] {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', folder]
  const files = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n')
  return files.filter((file) => file && exists(root, file))
}

const wantedIn = (files: string[]): string[] => [
  ...files.filter((file) => folderOf(file) === 'guides'),
  ...['decisions', 'active']
    .filter((folder) => files.some((file) => folderOf(file) === folder))
    .map((folder) => `docs/${folder}/`),
]

const untitled = ({ file, lines }: Doc): string[] =>
  lines[0]?.text.startsWith('# ') ? [] : [`${file}:1: starts with a "# Title"`]

const toArchive = (docs: Doc[]): string[] =>
  docs.flatMap(({ lines }) =>
    lines.filter(({ text }) => text.includes('docs/archive')).map(({ at }) => `${at}: ${FROZEN}`),
  )
