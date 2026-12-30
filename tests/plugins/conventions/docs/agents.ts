import { bodyOf, cellsOf, type Doc, goneIn, isDivider, isRow, type Line, ticked } from './text'

const MOST_LINES = 200

const HEAD = '| File | Read when |'

const FIRST = 'Read it first, with the Read tool, before any other tool call, in every session, questions included'

const ORDERS = ['Read it with the Read tool before ', 'Read it with the Read tool when ']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function agentsProblems(root: string, doc: Doc, wanted: string[], ordered: ReadonlySet<string>): string[] {
  const { file, lines } = doc
  const [head, divider, ...rows] = bodyOf(doc)
  const long = lines.length > MOST_LINES ? [`${file}: ${lines.length} lines, ${MOST_LINES} are the most`] : []
  if (head?.text !== HEAD || !divider || !isDivider(divider.text)) {
    return [...long, `${file}: after the title stands one table, "${HEAD}", and nothing else`]
  }
  const listed = rows.map(({ text }) => entryOf(text))
  const lacking = wanted.filter((entry) => !listed.includes(entry) && !ordered.has(entry))
  return [
    ...long,
    ...rows.flatMap((row, i) => rowProblems(root, row, i === 0)),
    ...rows
      .filter((_, i) => ordered.has(listed[i] ?? ''))
      .map(({ at }) => `${at}: .claude/rules/ points there: take the row out`),
    ...rows.filter((_, i) => listed.indexOf(listed[i] ?? '') !== i).map(({ at }) => `${at}: stands there twice`),
    ...lacking.map((entry) => `${file}: list \`${entry}\`, or point to it from a file in .claude/rules/`),
  ]
}

const entryOf = (text: string): string => ticked(cellsOf(text)[0] ?? '')[0] ?? ''

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowProblems(root: string, row: Line, isFirst: boolean): string[] {
  const { at, text } = row
  const [file = '', when = '', ...more] = cellsOf(text)
  const entry = entryOf(text)
  if (!isRow(text) || more.length || file !== `\`${entry}\`` || !when) {
    return [`${at}: a row is one backticked file and when to read it`]
  }
  const isOrder = isFirst ? when === FIRST : ORDERS.some((order) => when.startsWith(order))
  const isDoc = /^docs\/(.+\.md|\w+\/)$/.test(entry)
  return [
    ...(isDoc ? [] : [`${at}: \`${entry}\` is no .md file and no folder of docs/`]),
    ...(isOrder ? [] : [`${at}: write it as an order: "${isFirst ? FIRST : `${ORDERS.join('…" or "')}…`}"`]),
    ...goneIn(root, row),
  ]
}
