import ts from 'typescript'
import { imports, lineOf, list, nodesOf, parse, placeFile } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/frontend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Each alone: a stored list has no catch of its own, as StorageStoredValue drops only the entry that is damaged',
  'Set back: what an async function switches on before an await and off after it is switched off in a finally',
  'Answered: a file that begins a worker says what happens when it breaks, in onerror or a listener for error',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'src/frontend/schemas/lists.ts':
      'export const Lists = z.object({ maps: z.array(z.object({ id: z.string() })).catch([]) })\n',
    'src/frontend/services/lists.ts':
      "import { Lists } from '@/frontend/schemas/lists'\nconst stored = new StorageStoredValue('lists', Lists)\n",
  },
  {
    'src/frontend/services/Load.ts':
      'class Load {\n  async run() {\n    this.isRunning = true\n    await work()\n    this.isRunning = false\n  }\n}\n',
  },
  { 'src/frontend/services/work.ts': "const worker = new Worker('/work.js')\nworker.onmessage = answer\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'src/**/*.{ts,tsx}').flatMap((file) => {
    const source = parse(root, file)
    const nodes = nodesOf(source)
    return [
      ...nodes.flatMap((node) => [...listsIn(root, file, node), ...flagsIn(file, node)]),
      ...workersIn(file, nodes),
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function listsIn(root: string, file: string, node: ts.Node): string[] {
  if (!ts.isNewExpression(node) || node.expression.getText() !== 'StorageStoredValue') return []
  const schema = node.arguments?.[1]?.getText() ?? ''
  const places = [file, ...imports(root, file).map(({ to }) => placeFile(root, to) ?? '')].filter(Boolean)
  return places.flatMap((place) => {
    const source = parse(root, place)
    const told = nodesOf(source).find(
      (one): one is ts.VariableDeclaration => ts.isVariableDeclaration(one) && one.name.getText() === schema,
    )
    return nodesOf(told ?? source.endOfFileToken)
      .filter((one) => ts.isCallExpression(one) && /^z\s*\.array\([^]*\)\s*\.catch$/.test(one.expression.getText()))
      .map(
        (one) =>
          `${place}:${lineOf(source, one)}: one damaged entry empties the list: take default([]) and let StorageStoredValue drop it`,
      )
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function flagsIn(file: string, node: ts.Node): string[] {
  if (!ts.isFunctionLike(node) || !('body' in node) || !node.body) return []
  if (!ts.canHaveModifiers(node) || !ts.getModifiers(node)?.some(({ kind }) => kind === ts.SyntaxKind.AsyncKeyword))
    return []
  const inside = nodesOf(node.body)
  const waits = inside.filter(ts.isAwaitExpression)
  const switched = inside
    .filter(ts.isBinaryExpression)
    .filter((one) => /\.is[A-Z]\w* = (true|false)$/.test(one.getText()))
  return switched
    .filter((off) => off.right.kind === ts.SyntaxKind.FalseKeyword && !isInFinally(off))
    .filter((off) =>
      switched.some(
        (on) =>
          on.right.kind === ts.SyntaxKind.TrueKeyword &&
          on.left.getText() === off.left.getText() &&
          waits.some(({ pos }) => pos > on.pos && pos < off.pos),
      ),
    )
    .map(
      (off) => `${file}:${lineOf(off.getSourceFile(), off)}: ${off.left.getText()} stays on when it fails: use finally`,
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isInFinally(node: ts.Node): boolean {
  for (let one = node; !ts.isFunctionLike(one) && !ts.isSourceFile(one); one = one.parent)
    if (ts.isTryStatement(one.parent) && one.parent.finallyBlock === one) return true
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function workersIn(file: string, nodes: ts.Node[]): string[] {
  const begun = nodes.find((node) => ts.isNewExpression(node) && node.expression.getText() === 'Worker')
  const isAnswered = nodes.some(
    (node) =>
      (ts.isIdentifier(node) && node.text === 'onerror') ||
      (ts.isCallExpression(node) && /\.addEventListener\('error'/.test(node.getText())),
  )
  if (!begun || isAnswered) return []
  return [
    `${file}:${lineOf(begun.getSourceFile(), begun)}: who waits for this worker waits for ever when it breaks: give it an onerror`,
  ]
}
