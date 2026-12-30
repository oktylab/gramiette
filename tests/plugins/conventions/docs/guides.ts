import { cellsOf, type Doc, isDivider, isGone, isRow, type Line, proseOf, ticked } from './text'

const RULE = /^### (\d+)\. \S/

const NEXT_PART: Record<string, string> = { '': 'do', do: 'why', why: 'code' }

const SHAPE = 'a rule holds one **Do:** line, one **Why:** line, then at most one code block'

interface Section {
  head: Line
  name: string
  lines: Line[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function guideProblems(root: string, { file, lines }: Doc): string[] {
  const prose = proseOf(lines).slice(1)
  const sections = sectionsOf(prose)
  const [first] = prose.filter(({ text }) => text)
  if (!sections.length || !first?.text.startsWith('## ')) return [`${file}: after the title come its ## sections`]
  const at = sections.findIndex(({ name }) => name === 'Rules')
  const rules = sections[at]
  return [
    ...(rules && at < sections.length - 1 ? [`${rules.head.at}: ## Rules comes last`] : []),
    ...sections.filter(({ name }) => name !== 'Rules').flatMap((section) => sourceProblems(root, section)),
    ...(rules ? ruleProblems(lines.slice(rules.head.number)) : []),
    ...tableProblems(prose),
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
function sourceProblems(root: string, { head, name, lines: [first] }: Section): string[] {
  if (!first?.text.startsWith('**Source:** ')) {
    return [`${head.at}: open "${name}" with a **Source:** line that names the files its facts come from`]
  }
  const named = ticked(first.text)
  return named.length
    ? named.filter((path) => isGone(root, path)).map((path) => `${first.at}: \`${path}\` does not exist`)
    : [`${first.at}: names no file in backticks`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ruleProblems(lines: Line[]): string[] {
  const problems: string[] = []
  let count = 0
  let last = ''
  let isCode = false
  for (const { at, text } of lines) {
    const isFence = text.startsWith('```')
    if (isCode || !text) {
      if (isFence) isCode = false
      continue
    }
    const number = RULE.exec(text)?.[1]
    if (number) {
      if (count && !['why', 'code'].includes(last)) problems.push(`${at}: the rule before it lacks a line: ${SHAPE}`)
      count += 1
      last = ''
      if (Number(number) !== count) problems.push(`${at}: number this rule ${count}`)
      continue
    }
    const part = partOf(text)
    if (!count || part !== NEXT_PART[last]) problems.push(`${at}: ${SHAPE}, under a "### ${count || 1}. Title"`)
    else last = part
    isCode = isFence
  }
  const end = lines.at(-1)?.at ?? ''
  return ['why', 'code'].includes(last) ? problems : [...problems, `${end}: the last rule lacks a line: ${SHAPE}`]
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
function tableProblems(prose: Line[]): string[] {
  let columns: string[] = []
  return prose.flatMap((line, i) => {
    if (!isRow(line.text)) columns = []
    if (!isRow(line.text) || isDivider(line.text)) return []
    if (!columns.length) {
      const isHead = isDivider(prose[i + 1]?.text ?? '')
      if (isHead) columns = cellsOf(line.text)
      return isHead ? [] : [`${line.at}: a table starts with a row of titles`]
    }
    const cells = cellsOf(line.text)
    const run = cells[columns.indexOf('Run')]
    const entry = cells[columns.indexOf('Entry point')]
    return [
      ...(cells.length === columns.length ? [] : [`${line.at}: ${cells.length} cells under ${columns.length} titles`]),
      ...(run === undefined || ticked(run).length ? [] : [`${line.at}: the Run cell holds the command in backticks`]),
      ...(entry === undefined || entry === `\`${ticked(entry)[0]}\``
        ? []
        : [`${line.at}: the Entry point cell holds one path`]),
    ]
  })
}
