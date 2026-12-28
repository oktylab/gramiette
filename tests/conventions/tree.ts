import { existsSync, globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

interface Import {
  /** `src/...` without an ending, or `node_modules/<package>` */
  to: string
  line: number
  /** gone at run time */
  type: boolean
}

export const read = (root: string, file: string): string => readFileSync(path.join(root, file), 'utf8')
export const exists = (root: string, file: string): boolean => existsSync(path.join(root, file))

export const lineOf = (source: ts.SourceFile, node: ts.Node): number =>
  source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function list(root: string, ...patterns: string[]): string[] {
  const found = patterns.flatMap((pattern) => globSync(pattern, { cwd: root }))
  return [...new Set(found)].map((file) => file.split(path.sep).join('/')).sort()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function parse(root: string, file: string): ts.SourceFile {
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  return ts.createSourceFile(file, read(root, file), ts.ScriptTarget.Latest, true, kind)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nodesOf(source: ts.SourceFile): ts.Node[] {
  const below = (node: ts.Node): ts.Node[] => {
    const nodes = [node]
    ts.forEachChild(node, (child) => void nodes.push(...below(child)))
    return nodes
  }
  return below(source)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function imports(root: string, file: string): Import[] {
  const source = parse(root, file)
  return nodesOf(source).flatMap((node) => {
    const found = importIn(node)
    return found ? [{ to: placeOf(found.name, file), line: lineOf(source, node), type: found.type }] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function importIn(node: ts.Node): { name: string; type: boolean } | null {
  if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
    return { name: node.moduleSpecifier.text, type: node.importClause?.isTypeOnly ?? false }
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
    return { name: node.moduleSpecifier.text, type: node.isTypeOnly }
  }
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
    const name = node.arguments.at(0)
    return name && ts.isStringLiteral(name) ? { name: name.text, type: false } : null
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeOf(name: string, from: string): string {
  const place = (): string => {
    if (name.startsWith('@/')) return `src/${name.slice(2)}`
    return name.startsWith('.') ? path.posix.join(path.posix.dirname(from), name) : `node_modules/${name}`
  }
  return place().replace(/\.(ts|tsx|css)$/, '')
}
