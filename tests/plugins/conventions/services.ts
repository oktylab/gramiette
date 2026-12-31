import ts from 'typescript'
import { classProblems } from './classes'
import { lineOf, list, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'One class: a file holds its imports and one class that extends Service, and nothing beside it',
  'Dependencies: a field is another service, a repository or a client, taken with this.scope.use, or what outlives a question, taken from this.scope.shared',
  'One door: scope.use stands in a field and never inside of a method',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/backend/services/diary/DayService.ts': 'class DayService extends Service {}\n\nconst MOST = 3\n' },
  { 'src/backend/services/diary/DayService.ts': 'class DayService extends Service {\n  most = 3\n}\n' },
  {
    'src/backend/services/diary/DayService.ts':
      'class DayService extends Service {\n  get() {\n    this.scope.use(Days)\n  }\n}\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const TAKEN = /^this\.scope\.((shared\.)?use\(\w+\)|shared\.kept<[\w[\]]+>\([\w.]+\))$/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return [
    ...classProblems(root, 'backend/services', 'Service'),
    ...list(root, 'src/backend/services/**/*.ts').flatMap((file) => {
      const source = parse(root, file)
      return source.statements
        .filter(ts.isClassDeclaration)
        .flatMap(({ members }) => [...members])
        .flatMap((member) => {
          const at = `${file}:${lineOf(source, member)}`
          if (ts.isPropertyDeclaration(member)) {
            if (TAKEN.test(member.initializer?.getText() ?? '')) return []
            return [
              `${at}: a field names whom the service works with: this.scope.use(…); a number goes to src/backend/config`,
            ]
          }
          return /\bscope\.(shared\.)?use\(/.test(member.getText())
            ? [`${at}: name whom this works with in a field, so that the first lines tell it`]
            : []
        })
    }),
  ]
}
