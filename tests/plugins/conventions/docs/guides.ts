import { cellsOf, type Doc, isDivider, isRow, type Line, namedIn, proseOf, ticked } from './text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const RULE = /^### (\d+)\. \S/

const NEXT_PART: Record<string, string> = { '': 'do', do: 'why', why: 'code' }

const SHAPE = 'a rule holds one `**Do:**` line, one `**Why:**` line, then at most one code block'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Section {
  head: Line
  name: string
  lines: Line[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function guideProblems(root: string, { file, lines }: Doc): string[] {
  const prose = proseOf(lines)
  const sections = sectionsOf(prose.slice(1))
  const [first] = prose.slice(1).filter(({ text }) => text)
  if (!sections.length) return [`${file}: hold at least one \`## Section\``]
  if (!first?.text.startsWith('## ')) return [`${first?.at}: only \`## Section\`s belong after the title`]
  const at = sections.findIndex(({ name }) => name === 'Rules')
  const rules = sections[at]
  return [
    ...(rules && at < sections.length - 1 ? [`${rules.head.at}: put \`## Rules\` last`] : []),
    ...sections.filter(({ name }) => name !== 'Rules').flatMap((section) => sourceProblems(root, section)),
    ...(rules ? ruleProblems(rules.head, lines.slice(rules.head.number)) : []),
    ...tableProblems(root, prose),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sectionsOf(prose: Line[]): Section[] {
  const sections: Section[] = []
  for (const line of prose) {
    if (line.text.startsWith('## ')) sections.push({ head: line, name: line.text.slice(3), lines: [] })
    else if (line.text) sections.at(-1)?.lines.push(line)
  }
  return sections
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const sourceProblems = (root: string, { head, name, lines: [first] }: Section): string[] =>
  first?.text.startsWith('**Source:** ')
    ? namedIn(root, first)
    : [`${head.at}: open \`## ${name}\` with a \`**Source:**\` line naming the files its facts come from`]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ruleProblems(head: Line, lines: Line[]): string[] {
  const problems: string[] = []
  const rules: { at: string; last: string }[] = []
  let isCode = false
  for (const { at, text } of lines) {
    const isFence = text.startsWith('```')
    if (isCode || !text) {
      if (isFence) isCode = false
      continue
    }
    const number = RULE.exec(text)?.[1]
    const rule = rules.at(-1)
    if (number) {
      rules.push({ at, last: '' })
      if (Number(number) !== rules.length) problems.push(`${at}: number this rule ${rules.length}`)
    } else if (!rule) return [...problems, `${at}: only \`### N. Title\` rules belong in \`## Rules\``]
    else if (partOf(text) === NEXT_PART[rule.last]) rule.last = partOf(text)
    else problems.push(`${at}: ${SHAPE}`)
    isCode = isFence
  }
  return [
    ...problems,
    ...rules.filter(({ last }) => !last).map(({ at }) => `${at}: this rule has no \`**Do:**\` line`),
    ...rules.filter(({ last }) => last === 'do').map(({ at }) => `${at}: this rule has no \`**Why:**\` line`),
    ...(rules.length ? [] : [`${head.at}: hold at least one \`### 1. Title\` rule under \`## Rules\``]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partOf(text: string): string {
  if (text.startsWith('**Do:** ')) return 'do'
  if (text.startsWith('**Why:** ')) return 'why'
  return text.startsWith('```') ? 'code' : 'other'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tableProblems(root: string, prose: Line[]): string[] {
  let columns: string[] = []
  return prose.flatMap(({ at, number, text }, i) => {
    if (!isRow(text)) columns = []
    if (!isRow(text) || isDivider(text)) return []
    if (isDivider(prose[i + 1]?.text ?? '')) {
      columns = cellsOf(text)
      return []
    }
    return cellsOf(text).flatMap((cell, i) => {
      if (columns[i] === 'Run' && !ticked(cell).length)
        return [`${at}: the \`Run\` cell holds the command in backticks`]
      if (columns[i] !== 'Entry point') return []
      return cell === `\`${ticked(cell)[0]}\``
        ? namedIn(root, { at, number, text: cell })
        : [`${at}: the \`Entry point\` cell holds one backticked path, nothing else`]
    })
  })
}
