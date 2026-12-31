import path from 'node:path'
import ts from 'typescript'
import { ownerOf } from '../../../tooling/eslint/scopes/owners'
import { imports, lineOf, list, nodesOf, parse, placeFile } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/frontend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'No splinters: a component of twelve lines or fewer that only draws, used in one place of its owner, is written there',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'src/frontend/features/today/components/day/TodayName.tsx':
      'interface TodayNameProps {}\n\nexport function TodayName(_props: TodayNameProps) {\n  return <b />\n}\n',
    'src/frontend/features/today/components/day/TodayDay.tsx':
      "import { TodayName } from './TodayName'\n\ninterface TodayDayProps {}\n\nexport function TodayDay(_props: TodayDayProps) {\n  return <TodayName />\n}\n",
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FEW = 12

const MOST = 80

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Part {
  lines: number
  decides: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/{app,frontend}/**/*.{ts,tsx}')
  const users = new Map<string, Set<string>>()
  for (const file of files) {
    for (const { to } of imports(root, file)) {
      const used = placeFile(root, to)
      if (used?.endsWith('.tsx')) users.set(used, (users.get(used) ?? new Set()).add(file))
    }
  }
  return list(root, 'src/frontend/**/components/**/*.tsx').flatMap((file) => {
    const [user, ...others] = users.get(file) ?? []
    if (!user?.endsWith('.tsx') || others.length || ownerOf(user) !== ownerOf(file)) return []
    const [part, around] = [partIn(root, file), partIn(root, user)]
    const name = path.basename(file, '.tsx')
    if (!part || !around || part.decides || part.lines > FEW || around.lines + part.lines > MOST) return []
    if (placesOf(root, user, name) !== 1) return []
    return [`${file}: ${part.lines} lines, only in ${user}: write it there`]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partIn(root: string, file: string): Part | null {
  const source = parse(root, file)
  const name = path.basename(file, '.tsx')
  const part = source.statements.filter(ts.isFunctionDeclaration).find((one) => one.name?.text === name)
  if (!part) return null
  const last = source.getLineAndCharacterOfPosition(part.end).line + 1
  const isMore = part.body?.statements.some((one) => !ts.isReturnStatement(one)) ?? true
  const decides =
    isMore || nodesOf(part).some((one) => ts.isCallExpression(one) && /^use[A-Z]/.test(one.getText(source)))
  return { lines: last - lineOf(source, part) + 1, decides }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placesOf(root: string, file: string, name: string): number {
  const said = nodesOf(parse(root, file)).filter((node) => ts.isIdentifier(node) && node.text === name)
  const tags = said.filter(
    ({ parent }) =>
      ts.isJsxSelfClosingElement(parent) || ts.isJsxOpeningElement(parent) || ts.isImportSpecifier(parent),
  )
  const closing = said.filter(({ parent }) => ts.isJsxClosingElement(parent))
  return said.length - closing.length === tags.length ? tags.length - 1 : 0
}
