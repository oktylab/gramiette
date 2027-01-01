import { classProblems } from './classes'
import { imports, list, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'One class: a file holds its imports and one class that extends Repository, and nothing beside it',
  'Alone: a repository takes nothing from another repository',
  'Shapes: no SQL builds JSON for a column, because the shape of the column never sees it',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'src/backend/repositories/diary/DayRepository.ts':
      'class DayRepository extends Repository {}\n\nclass Days extends Repository {}\n',
  },
  {
    'src/backend/repositories/diary/DayRepository.ts':
      "import '@/backend/repositories/foods/FoodRepository'\n\nclass DayRepository extends Repository {}\n",
  },
  {
    'src/backend/repositories/diary/DayRepository.ts':
      'class DayRepository extends Repository {\n  put() {\n    return sql`jsonb_set(data, 1)`\n  }\n}\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return [
    ...classProblems(root, 'backend/repositories', 'Repository'),
    ...list(root, 'src/backend/repositories/**/*.ts').flatMap((file) =>
      imports(root, file)
        .filter(({ to }) => to.startsWith('src/backend/repositories/'))
        .map(({ to, line }) => `${file}:${line}: takes ${to}: let the service ask both`),
    ),
    ...list(root, 'src/backend/repositories/**/*.ts').flatMap((file) =>
      read(root, file)
        .split('\n')
        .flatMap((line, i) =>
          /jsonb_(set|insert|build_|object)/.test(line)
            ? [`${file}:${i + 1}: builds JSON in SQL: read the row, change it and write it through its column`]
            : [],
        ),
    ),
  ]
}
