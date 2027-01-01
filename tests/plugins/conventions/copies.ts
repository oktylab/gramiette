import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/code.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Written once: no fifty words of code in a row stand in two places',
  'One function: no function says the same as another with other names of its own',
  'One shape: no two interfaces of one side have the same fields with the same types',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SUM =
  'const rows = list.filter((one) => one.isOpen && one.size > 2).map((one) => one.size * 2 + one.gap - one.edge)\n  const most = Math.max(...rows, list.length)'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  Object.fromEntries(
    ['a', 'b'].map((name) => [
      `src/shared/utils/${name}.ts`,
      `export function ${name}(list: Row[]): number {\n  ${SUM}\n  log('${name}')\n  return rows.reduce((sum, size) => sum + size, 0) + Math.max(...rows) + Math.min(...rows) + rows.length + 1\n}\n`,
    ]),
  ),
  {
    'src/shared/utils/a.ts':
      'export function a(x: number, y: number): number {\n  return Math.hypot(x - y, y - x) * Math.PI + (x + y) / 2\n}\n',
    'src/shared/utils/b.ts':
      'export function b(p: number, q: number): number {\n  return Math.hypot(p - q, q - p) * Math.PI + (p + q) / 2\n}\n',
  },
  {
    'src/shared/utils/a.ts': 'export interface Point {\n  x: number\n  y: number\n}\n',
    'src/shared/utils/b.ts': 'export interface Corner {\n  y: number\n  x: number\n}\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FILES = 'src/**/*.{ts,tsx}'

const TABLES = /\.gen\.ts$|\/(config|enums|schemas|messages|database\/tables)\/|^src\/app\//

const LEAST = { words: 50, ofFunction: 18 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Word {
  text: string
  line: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, FILES)
  const code = files.filter((file) => !TABLES.test(file))
  return [...runs(root, code), ...functions(root, code), ...shapes(root, files)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordsOf(source: ts.SourceFile, top: ts.Node, nameFor: (node: ts.Node) => string): Word[] {
  const words: Word[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) return
    if (node.getChildCount(source) > 0) return node.getChildren(source).forEach(visit)
    const text = nameFor(node)
    if (text) words.push({ text, line: lineOf(source, node) })
  }
  visit(top)
  return words
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function runs(root: string, files: string[]): string[] {
  const seen = new Map<string, { file: string; at: number; line: number }>()
  const found: string[] = []
  for (const file of files) {
    const source = parse(root, file)
    const words = wordsOf(source, source, (node) => node.getText(source))
    let until = 0
    for (let at = 0; at + LEAST.words <= words.length; at++) {
      const run = words.slice(at, at + LEAST.words)
      const key = run.map(({ text }) => text).join('\u0001')
      const line = run.at(0)?.line ?? 0
      const before = seen.get(key)
      if (!before) seen.set(key, { file, at, line })
      else if (at >= until && (before.file !== file || at - before.at >= LEAST.words)) {
        found.push(`${before.file}:${before.line} and ${file}:${line} say the same: write it once and use it in both`)
        until = at + LEAST.words
      }
    }
  }
  return found
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function functions(root: string, files: string[]): string[] {
  const seen = new Map<string, string>()
  return files.flatMap((file) => {
    const source = parse(root, file)
    return nodesOf(source).flatMap((node) => {
      if (!ts.isFunctionDeclaration(node) && !ts.isArrowFunction(node) && !ts.isMethodDeclaration(node)) return []
      const words = bodyOf(source, node)
      if (words.length < LEAST.ofFunction) return []
      const at = `${file}:${lineOf(source, node)}`
      const twin = seen.get(words.join(' '))
      if (!twin) seen.set(words.join(' '), at)
      return twin ? [`${twin} and ${at} are the same function: keep one and use it in both`] : []
    })
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bodyOf(source: ts.SourceFile, node: ts.FunctionLikeDeclaration): string[] {
  if (!node.body) return []
  const own = new Map<string, string>()
  const declare = (name: ts.BindingName): void => {
    if (ts.isIdentifier(name)) own.set(name.text, `$${own.size}`)
    else name.elements.forEach((one) => ts.isBindingElement(one) && declare(one.name))
  }
  for (const one of nodesOf(node)) {
    if (ts.isParameter(one) || ts.isVariableDeclaration(one) || ts.isFunctionDeclaration(one)) {
      if (one.name) declare(one.name)
    }
  }
  return wordsOf(source, node.body, (one) => {
    if (ts.findAncestor(one, (above) => above === node.body || ts.isTypeNode(above)) !== node.body) return ''
    const text = one.getText(source)
    const isProperty = ts.isPropertyAccessExpression(one.parent) && one.parent.name === one
    if (!ts.isIdentifier(one)) return /^[;,]$/.test(text) ? '' : text
    return isProperty ? text : (own.get(text) ?? text)
  }).map(({ text }) => text)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function shapes(root: string, files: string[]): string[] {
  return ['frontend', 'backend'].flatMap((side) => {
    const seen = new Map<string, string>()
    return files
      .filter((file) => file.startsWith(`src/${side}/`) || file.startsWith('src/shared/'))
      .flatMap((file) => {
        const source = parse(root, file)
        return nodesOf(source)
          .filter(ts.isInterfaceDeclaration)
          .filter(({ name, members }) => !name.text.endsWith('Props') && members.length > 1)
          .flatMap((one) => {
            const fields = one.members.map((member) => member.getText(source).replaceAll(/\s+/g, ' ')).sort()
            const key = `${one.heritageClauses?.map((from) => from.getText(source)).join() ?? ''}|${fields.join(';')}`
            const at = `${file}:${lineOf(source, one)}: ${one.name.text}`
            const twin = seen.get(key)
            if (!twin) seen.set(key, at)
            const isTold = side === 'backend' && !/src\/backend/.test(`${twin} ${at}`)
            return twin && !isTold ? [`${twin} and ${at} have the same fields: take one from the other`] : []
          })
      })
  })
}
