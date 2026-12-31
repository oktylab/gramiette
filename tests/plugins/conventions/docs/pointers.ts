import { exists, list, read } from '../tree'
import { bodyOf, cellsOf, type Doc, isDivider, isGone, isPath, isRow, type Line, namedIn, ticked } from './text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const MOST_LINES = 200

const HEAD = '| File | Read when |'

const COMMANDS = '| To | Run |'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FIRST =
  'Read it first, with the Read tool, before any other tool call, in every session, questions included'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ORDERS = ['Read it with the Read tool before ', 'Read it with the Read tool when ']

const MODULES = 'tests/plugins/conventions/'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Pointer {
  file: string
  isScoped: boolean
  globs: string[]
  order: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const pointersIn = (root: string): Pointer[] =>
  list(root, '.claude/rules/*.md').map((file) => {
    const [head = '', ...body] = read(root, file).split('\n---\n')
    const globs = [...head.matchAll(/^\s+- "([^"]+)"$/gm)].map((match) => match[1] ?? '')
    return { file, isScoped: head.startsWith('---\npaths:\n'), globs, order: body.join('\n---\n').trim() }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pointerProblems(root: string, pointers: Pointer[]): string[] {
  return pointers.flatMap(({ file, isScoped, globs, order }) => {
    const named = ticked(order)
    const places = globs.map((glob) => glob.replace(/\*\*$/, ''))
    return [
      ...(isScoped && globs.length ? [] : [`${file}: start with a \`paths:\` frontmatter listing the globs it covers`]),
      ...globs.filter((glob) => !list(root, glob).length).map((glob) => `${file}: \`${glob}\` matches no file`),
      ...(order.startsWith('Read ') ? [] : [`${file}: hold one order that starts \`Read \``]),
      ...places
        .filter((place) => !named.includes(place))
        .map(
          (place) =>
            `${file}: name \`${place}\` in the order: Claude shows it without its \`paths:\`, so the order says where it applies`,
        ),
      ...named
        .filter((token) => (isPath(token) || token.endsWith('.md')) && isGone(root, token))
        .map((token) => `${file}: \`${token}\` does not exist`),
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function agentsProblems(root: string, doc: Doc, files: string[], pointers: Pointer[]): string[] {
  const { file, lines } = doc
  const body = bodyOf(doc)
  const commands = body.findIndex(({ text }) => text === COMMANDS)
  const [head, divider, ...rows] = commands < 0 ? body : body.slice(0, commands)
  const long = lines.length > MOST_LINES ? [`${file}: ${lines.length} lines, keep it under ${MOST_LINES}`] : []
  if (head?.text !== HEAD || !isDivider(divider?.text ?? '') || !rows.length) {
    return [...long, `${file}: after the title, hold only a \`${HEAD}\` table and one of the commands`]
  }
  const ordered = new Set(pointers.flatMap(({ order }) => ticked(order)))
  const listed = rows.map(({ text }) => entryOf(text).replace(/\/$/, ''))
  const lacking = wantedIn(files).filter((entry) => !listed.includes(entry) && !ordered.has(entry))
  return [
    ...long,
    ...rows.flatMap((row, i) => rowProblems(root, row, i === 0)),
    ...rows
      .filter((_, i) => ordered.has(listed[i] ?? ''))
      .map(({ at }) => `${at}: it already loads through \`.claude/rules/\`: remove its row`),
    ...rows.filter((_, i) => listed.indexOf(listed[i] ?? '') !== i).map(({ at }) => `${at}: it is already listed`),
    ...lacking.map((entry) => `${file}: list \`${entry}\` in the table, or order it from a \`.claude/rules/\` file`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const entryOf = (text: string): string => ticked(cellsOf(text)[0] ?? '')[0] ?? ''

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const wantedIn = (files: string[]): string[] => [
  ...files.filter((file) => file.startsWith('docs/guides/')),
  ...['docs/decisions', 'docs/active'].filter((folder) => files.some((file) => file.startsWith(`${folder}/`))),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowProblems(root: string, row: Line, isFirst: boolean): string[] {
  const { at, number, text } = row
  const [file = '', when = '', ...more] = cellsOf(text)
  const entry = entryOf(text)
  if (!isRow(text) || more.length || file !== `\`${entry}\`` || !when) {
    return [`${at}: a row is one backticked file, then when to read it`]
  }
  const isOrder = isFirst ? when === FIRST : ORDERS.some((order) => when.startsWith(order))
  return [
    ...(/^docs\/.*(\.md|\/)$/.test(entry)
      ? []
      : [`${at}: \`${entry}\` is not a \`.md\` file or a folder of \`docs/\``]),
    ...(isOrder
      ? []
      : [
          `${at}: write when to read it as an order: ${isFirst ? FIRST : ORDERS.map((one) => `${one}...`).join(' or ')}`,
        ]),
    ...namedIn(root, { at, number, text: file }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const conventionProblems = (root: string): string[] =>
  list(root, `${MODULES}*.ts`, `${MODULES}*/index.ts`)
    .filter((file) => /^export (async function|function|const) problems\b/m.test(read(root, file)))
    .filter((file) => !exists(root, /^export const guide = '([^']+\.md)'$/m.exec(read(root, file))?.[1] ?? 'none'))
    .map((file) => `${file}: export the \`guide\` this convention holds the rules of, a file that exists`)
