import ts from 'typescript'
import { classProblems } from './classes'
import { lineOf, list, parse } from './tree'

export const guide = 'docs/guides/services.md'

export const rules = [
  'One class: a file holds its imports and one class that extends Service, and nothing beside it',
  'Dependencies: a field is another service, a repository or a client, taken with this.scope.use or this.scope.shared.use',
  'One door: scope.use stands in a field and never inside of a method',
]

const TAKEN = /^this\.scope\.(shared\.)?use\(\w+\)$/

export function problems(root: string): string[] {
  return [
    ...classProblems(root, 'services', 'Service'),
    ...list(root, 'src/services/**/*.ts').flatMap((file) => {
      const source = parse(root, file)
      return source.statements
        .filter(ts.isClassDeclaration)
        .flatMap(({ members }) => [...members])
        .flatMap((member) => {
          const at = `${file}:${lineOf(source, member)}`
          if (ts.isPropertyDeclaration(member)) {
            if (TAKEN.test(member.initializer?.getText() ?? '')) return []
            return [`${at}: a field names whom the service works with: this.scope.use(…); a number goes to src/config`]
          }
          return /\bscope\.(shared\.)?use\(/.test(member.getText())
            ? [`${at}: name whom this works with in a field, so that the first lines tell it`]
            : []
        })
    }),
  ]
}
