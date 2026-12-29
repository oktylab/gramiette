import { execFileSync } from 'node:child_process'
import { exists, list, read } from './tree'

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.md$/
const PLACES = /^docs\/((guides|decisions|active|archive)\/[^/]+|changelog\.md|privacy\.md)$/
const POINTER = /^Read `docs\/guides\/[a-z-]+\.md` with the Read tool before any work in .+, questions included\.$/
const PARTS = ['**Do:**', '**Why:**']
// `next dev` writes this block into AGENTS.md again on every start.
const NEXT_BLOCK = /<!-- BEGIN:nextjs-agent-rules -->[\s\S]*?<!-- END:nextjs-agent-rules -->/
// Characters; a shorter line may well stand twice.
const SENTENCE = 60

interface Line {
  file: string
  number: number
  text: string
}

const placeOf = ({ file, number }: Line): string => `${file}:${number}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// AGENTS.md, docs/ and .claude/rules/, as `docs/guides/docs.md` wants them. docs/archive/ is history: its paths may be
// gone.
export function problems(root: string): string[] {
  const docs = notIgnored(root, 'docs')
  const guides = docs.filter((file) => file.startsWith('docs/guides/'))
  const decisions = docs.filter((file) => file.startsWith('docs/decisions/'))
  const current = docs.filter((file) => !file.startsWith('docs/archive/'))
  const rules = list(root, '.claude/rules/*.md')
  return [
    ...docs.flatMap(misplaced),
    ...guides.flatMap((file) => [...rulesOf(file, read(root, file)), ...pointersTo(root, file, rules)]),
    ...rules.flatMap((file) => brokenPointer(root, file)),
    ...['AGENTS.md', 'README.md', ...rules, ...current].flatMap((file) => missingPaths(root, file)),
    ...writtenBadly(['AGENTS.md', ...guides, ...rules, ...decisions].flatMap((file) => proseOf(linesOf(root, file)))),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What git ignores is nobody's business but its owner's.
function notIgnored(root: string, folder: string): string[] {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', folder]
  const files = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n')
  return files.filter((file) => file && exists(root, file))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function linesOf(root: string, file: string): Line[] {
  // the lines after the block keep their numbers
  const text = read(root, file).replace(NEXT_BLOCK, (block) => block.replace(/.+/g, ''))
  return text.split('\n').map((line, index) => ({ file, number: index + 1, text: line }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misplaced(file: string): string[] {
  const where = `${file}: docs/ holds only guides/, decisions/, active/, archive/, the changelog and the privacy page; move it there or delete it`
  const name = file.split('/').at(-1) ?? ''
  return [
    ...(PLACES.test(file) ? [] : [where]),
    ...(NAME.test(name) ? [] : [`${file}: name it with lowercase words joined by hyphens`]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A guide ends in its rules, numbered in order, each with one **Do:** and one **Why:**.
function rulesOf(file: string, text: string): string[] {
  const [, section = '', ...more] = text.split('\n## Rules\n')
  if (!text.includes('\n## Rules\n')) return [`${file}: end it with a "## Rules" section`]
  const isLast = !more.length && !section.includes('\n## ')
  const rules = section.split(/\n(?=### )/).slice(1)
  return [
    ...(isLast ? [] : [`${file}: "## Rules" comes last`]),
    ...rules.flatMap((rule, index) => {
      const title = rule.split('\n', 1).join('')
      const lacking = PARTS.filter((part) => rule.split(part).length !== 2)
      return [
        ...(title.startsWith(`### ${index + 1}. `) ? [] : [`${file}: "${title}" should be numbered ${index + 1}`]),
        ...lacking.map((part) => `${file}: "${title}" needs one ${part} line`),
      ]
    }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pointersTo(root: string, guide: string, rules: string[]): string[] {
  const pointers = ['AGENTS.md', ...rules].filter((file) => read(root, file).includes(guide))
  if (pointers.length === 1) return []
  const found = pointers.join(', ') || 'none'
  return [`${guide}: needs exactly one pointer, from .claude/rules/ or AGENTS.md, and has ${found}`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The paths it is loaded for exist, and its text is one order.
function brokenPointer(root: string, file: string): string[] {
  const [, head = '', body = ''] = read(root, file).split(/^---$/m)
  const globs = [...head.matchAll(/- "(.+)"/g)].map((match) => match.at(1) ?? '')
  const order = `${file}: its text is one order, "Read \`docs/guides/<name>.md\` with the Read tool before any work in <paths>, questions included."`
  return [
    ...globs.filter((glob) => !list(root, glob).length).map((glob) => `${file}: "${glob}" matches no file`),
    ...(POINTER.test(body.trim()) ? [] : [order]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function missingPaths(root: string, file: string): string[] {
  return linesOf(root, file).flatMap((line) =>
    [...line.text.matchAll(/`([^`\s]+\/[^`\s]*)`/g)]
      .map((match) => match.at(1) ?? '')
      .filter((name) => !/[<*[{]|^(\/|https?:|\.\.\/|@)/.test(name) && !exists(root, name))
      .map((name) => `${placeOf(line)}: \`${name}\` does not exist: name the file that is there now`),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without the samples of code.
function proseOf(lines: Line[]): Line[] {
  let isCode = false
  return lines.filter(({ text }) => {
    const isFence = text.startsWith('```')
    if (isFence) isCode = !isCode
    return !isCode && !isFence
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// No dash as punctuation, and no line twice.
function writtenBadly(lines: Line[]): string[] {
  const first = new Map<string, Line>()
  return lines.flatMap((line) => {
    const { text } = line
    const dash = `${placeOf(line)}: write a comma, a colon or two sentences instead of a dash`
    const found = /[\u2013\u2014]/.test(text) ? [dash] : []
    if (text.length < SENTENCE || /^[|#]/.test(text)) return found
    const before = first.get(text)
    if (!before) first.set(text, line)
    return before ? [...found, `${placeOf(line)}: the same line stands in ${placeOf(before)}; keep one`] : found
  })
}
