import { classProblems } from './classes'
import { imports, list } from './tree'

export const guide = 'docs/guides/database.md'

export const rules = [
  'One class: a file holds its imports and one class that extends Repository, and nothing beside it; a Memory extends nothing',
  'Alone: a repository takes nothing from another repository',
]

export function problems(root: string): string[] {
  return [
    ...classProblems(root, 'repositories', 'Repository'),
    ...list(root, 'src/repositories/**/*.ts').flatMap((file) =>
      imports(root, file)
        .filter(({ to }) => to.startsWith('src/repositories/'))
        .map(({ to, line }) => `${file}:${line}: takes ${to}: let the service ask both`),
    ),
  ]
}
