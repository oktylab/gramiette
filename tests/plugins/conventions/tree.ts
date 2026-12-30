import { existsSync, globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

interface Import {
  to: string
  line: number
  type: boolean
  isLazy: boolean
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

const parsed = new Map<string, ts.SourceFile>()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function parse(root: string, file: string): ts.SourceFile {
  const known = parsed.get(`${root}/${file}`)
  if (known) return known
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const source = ts.createSourceFile(file, read(root, file), ts.ScriptTarget.Latest, true, kind)
  parsed.set(`${root}/${file}`, source)
  return source
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nodesOf(top: ts.Node): ts.Node[] {
  const nodes: ts.Node[] = []
  const visit = (node: ts.Node): void => {
    nodes.push(node)
    ts.forEachChild(node, visit)
  }
  visit(top)
  return nodes
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isRead(name: ts.Identifier): boolean {
  const { parent } = name
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === name
  if (ts.isPropertyAssignment(parent)) return parent.initializer === name
  if (ts.isVariableDeclaration(parent) || ts.isParameter(parent)) return parent.initializer === name
  if (ts.isBindingElement(parent)) return parent.initializer === name
  return !ts.isTypeNode(parent) && !ts.isImportSpecifier(parent) && !ts.isFunctionDeclaration(parent)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function importedNames(source: ts.SourceFile, from: RegExp): Set<string> {
  const names = source.statements
    .filter(ts.isImportDeclaration)
    .filter((one) => ts.isStringLiteral(one.moduleSpecifier) && from.test(one.moduleSpecifier.text))
    .flatMap(({ importClause: clause }) => {
      if (!clause || clause.isTypeOnly) return []
      const named = clause.namedBindings
      const listed = named && ts.isNamedImports(named) ? named.elements.filter((one) => !one.isTypeOnly) : []
      const whole = named && ts.isNamespaceImport(named) ? [named] : []
      return [...listed, ...whole, ...(clause.name ? [clause] : [])].map((one) => one.name?.text ?? '')
    })
  return new Set(names)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function imports(root: string, file: string): Import[] {
  const source = parse(root, file)
  return nodesOf(source).flatMap((node) => {
    const found = importIn(node)
    return found
      ? [
          {
            to: placeOf(found.name, file),
            line: lineOf(source, node),
            type: found.type,
            isLazy: ts.isCallExpression(node),
          },
        ]
      : []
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
export function placeOf(name: string, from: string): string {
  const place = (): string => {
    if (name.startsWith('@/')) return `src/${name.slice(2)}`
    return name.startsWith('.') ? path.posix.join(path.posix.dirname(from), name) : `node_modules/${name}`
  }
  return place().replace(/\.(ts|tsx|css)$/, '')
}

export const placeFile = (root: string, place: string): string | undefined =>
  place.startsWith('src/')
    ? [place, `${place}.ts`, `${place}.tsx`, `${place}/index.ts`].find(
        (file) => /\.tsx?$/.test(file) && exists(root, file),
      )
    : undefined
