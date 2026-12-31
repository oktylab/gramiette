import { exists, list, read } from '../tree'
import { guideProblems } from './guides'
import { agentsProblems, conventionProblems, FIRST, type Pointer, pointerProblems, pointersIn } from './pointers'
import { archiveProblems, decisionProblems, planProblems } from './records'
import { type Doc, docOf, goneIn, isDivider, leadNowhere, proseOf, ticked } from './text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/docs.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Place: docs/ holds guides/, decisions/, active/ and archive/, each file in lowercase-words.md, and nothing else',
  'Guides: a title, sections that open with a Source line, then Rules, each with a number, one Do, one Why and at most one code block',
  'Tables: a Run cell holds a command in backticks, an Entry point cell one path',
  'AGENTS.md: at most 200 lines, a title, a table with one guide or folder a row and when to read it, as an order, and the table of commands',
  'Pointers: a guide is pointed to from .claude/rules/ or from AGENTS.md, never from both, and a file of rules names every folder it covers',
  'Nothing stale: every path in backticks exists, and every name of the code in a guide is a word of the code',
  'One place: no line is written twice',
  'Decisions: a number, a date and a status, then Decision and Why',
  'Plans: Goal, Sources, Requirements, Open questions, Tasks and Done when; a task says what to read, prove and decide, names no code until it is done, and then what was found',
  'Archive: a plan that is over stands there under its stamp, and nothing points to it',
  'Words: no dash as punctuation',
  'Conventions: each one names the guide with its reasons',
  'Links: one that leads to a file here finds it, also in the README and what else is read first',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const AGENTS = `# A\n\n| File | Read when |\n| --- | --- |\n| \`docs/guides/a.md\` | ${FIRST} |\n`

const RULES = '# A\n\n## Rules\n\n### 1. B\n\n**Do:** This.\n**Why:** That.\n'

const FINE = { 'AGENTS.md': AGENTS, 'docs/guides/a.md': RULES }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PLAN = `# B

**Started:** 2026-01-01

## Goal

This.

## Sources

- The owner.

## Requirements

- **R1.** It is so.

## Open questions

None.

## Tasks

- [ ] T1. It is so (R1)
  - Read: \`a\`
  - Prove: that
  - Decide: which
  - Found:

## Done when

So.
`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { ...FINE, 'docs/notes.md': '# A\n' },
  { ...FINE, 'docs/guides/a.md': RULES.replace('**Why:** That.\n', '') },
  { ...FINE, 'docs/guides/a.md': '# A\n\n## B\n\n**Source:** `AGENTS.md`\n\n| Run |\n| --- |\n| this |\n' },
  { ...FINE, 'AGENTS.md': AGENTS.replace(FIRST, 'When it is needed') },
  { ...FINE, '.claude/rules/a.md': '---\npaths:\n  - "docs/**"\n---\n\nRead `docs/guides/a.md` before any work.\n' },
  { ...FINE, 'docs/guides/a.md': RULES.replace('This.', 'Write `src/gone.ts`.') },
  { ...FINE, 'docs/guides/a.md': `${RULES}\n### 2. C\n\n**Do:** This.\n**Why:** So.\n` },
  {
    ...FINE,
    'AGENTS.md': `${AGENTS}| \`docs/decisions/\` | Read it with the Read tool when it matters |\n`,
    'docs/decisions/0001-b.md':
      '# 0001. B\n\n**Date:** 2026-01-01\n\n**Status:** Open\n\n## Decision\n\nIt.\n\n## Why\n\nSo.\n',
  },
  {
    ...FINE,
    'AGENTS.md': `${AGENTS}| \`docs/active/\` | Read it with the Read tool when it goes on |\n`,
    'docs/active/b.md': PLAN,
  },
  { ...FINE, 'docs/archive/b.md': '# B\n\nThis.\n' },
  { ...FINE, 'docs/guides/a.md': RULES.replace('This.', 'This - and that.') },
  { ...FINE, 'tests/plugins/conventions/b.ts': 'export const problems = () => []\n' },
  { ...FINE, 'README.md': '# A\n\n[B](docs/guides/b.md)\n' },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PLACE = /^docs\/(guides|decisions|active|archive)\/[^/]+\.md$/

const NAME = /\/[a-z0-9]+(-[a-z0-9]+)*\.md$/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const CODE = [
  '{src,tests,tooling,.claude}/**/*.{ts,tsx,mjs,mts,json,css,sql,py,sh}',
  'mobile/android/app/src/main/**/*.{java,xml}',
  'mobile/{android,scripts}/**/*.{gradle,sh}',
  '*.{json,mjs,ts}',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const CODE_NAME = /^\.?([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)(?:\(\))?$/

const FIELDS = /^(\*\*(Date|Status|Started|Source):\*\*|> DO NOT FOLLOW)/

const SAID_OFTEN = ['none.', '- found:']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'docs/**/*').filter((file) => /\.\w+$/.test(file))
  const agents = docOf(root, 'AGENTS.md')
  const docs = files.filter((file) => PLACE.test(file)).map((file) => docOf(root, file))
  const followed = [agents, ...docs.filter(({ file }) => !file.startsWith('docs/archive/'))]
  const pointers = pointersIn(root)
  return [
    ...files
      .filter((file) => !PLACE.test(file))
      .map((file) => `${file}: not a place for docs: docs/ holds guides/, decisions/, active/ and archive/`),
    ...agentsProblems(root, agents, files, pointers),
    ...docs.flatMap((doc) => shapeProblems(root, doc, files)),
    ...followed.flatMap((doc) => commonProblems(root, doc)),
    ...repeated(followed),
    ...staleNames(
      root,
      docs.filter(({ file }) => file.startsWith('docs/guides/')),
    ),
    ...conventionProblems(root),
    ...[...list(root, '*.md').map((file) => docOf(root, file)), ...followed.slice(1)].flatMap((doc) =>
      leadNowhere(root, doc),
    ),
    ...pointerProblems(root, pointers),
    ...archiveLinks(
      followed.filter(({ file }) => !file.startsWith('docs/decisions/')),
      pointers,
    ),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function shapeProblems(root: string, doc: Doc, files: string[]): string[] {
  if (doc.file.startsWith('docs/guides/')) return guideProblems(root, doc)
  if (doc.file.startsWith('docs/decisions/')) return decisionProblems(doc, files)
  return doc.file.startsWith('docs/active/') ? planProblems(doc) : archiveProblems(doc)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function commonProblems(root: string, { file, lines }: Doc): string[] {
  const isNumbered = !file.startsWith('docs/decisions/') || /\/\d{4}-[a-z]/.test(file)
  return [
    ...(file === 'AGENTS.md' || (NAME.test(file) && isNumbered)
      ? []
      : [`${file}: name it with lowercase words joined by hyphens, a decision after a four digit number`]),
    ...(lines[0]?.text.startsWith('# ') ? [] : [`${file}:1: start with a \`# Title\` line`]),
    ...proseOf(lines).flatMap((line) => [
      ...goneIn(root, line),
      ...(/[\u2013\u2014]/.test(line.text) || line.text.replace(/^[- ]+/, '').includes(' - ')
        ? [`${line.at}: a dash used as punctuation; use a comma, colon or new sentence`]
        : []),
    ]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function repeated(docs: Doc[]): string[] {
  const seen = new Map<string, string>()
  return docs.flatMap(({ lines }) =>
    proseOf(lines).flatMap(({ at, number, text }) => {
      const words = text.trim().replace(/\s+/g, ' ').toLowerCase()
      const isHead = isDivider(text) || isDivider(lines[number]?.text ?? '')
      if (!words || words.startsWith('#') || isHead || FIELDS.test(text) || SAID_OFTEN.includes(words)) return []
      const first = seen.get(words)
      if (first) return [`${at}: repeats ${first}; keep the fact in one file and link to it`]
      seen.set(words, at)
      return []
    }),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function staleNames(root: string, guides: Doc[]): string[] {
  const words = new Set(list(root, ...CODE).flatMap((file) => read(root, file).match(/[A-Za-z_]\w*/g) ?? []))
  return guides.flatMap(({ lines }) =>
    proseOf(lines).flatMap(({ at, text }) =>
      ticked(text).flatMap((token) => {
        const parts = CODE_NAME.exec(token)?.[1]?.split('.') ?? []
        const gone = exists(root, token) ? undefined : parts.find((part) => !words.has(part))
        return gone ? [`${at}: \`${token}\` names \`${gone}\`, which nothing in the code defines: fix or drop it`] : []
      }),
    ),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const archiveLinks = (docs: Doc[], pointers: Pointer[]): string[] =>
  [
    ...docs.flatMap(({ lines }) => lines.filter(({ text }) => text.includes('docs/archive')).map(({ at }) => at)),
    ...pointers.filter(({ order }) => order.includes('docs/archive')).map(({ file }) => file),
  ].map((at) => `${at}: points into \`docs/archive/\`; finished plans are not instructions`)
