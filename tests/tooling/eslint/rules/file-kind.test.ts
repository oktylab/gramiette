import { fileKind } from '../../../../tooling/eslint/rules/file-kind'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('file-kind', fileKind, {
  valid: [
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: `'use client'\n\ninterface CardProps {\n  a: string\n}\n\nexport function Card({ a }: CardProps): ReactElement {\n  return <p>{a}</p>\n}`,
    },
    {
      filename: '/src/frontend/features/a/useCard.ts',
      code: 'interface Near {\n  a: string\n}\n\nexport function useCard() {}',
    },
    {
      filename: '/src/frontend/services/a/Store.ts',
      code: 'export class Store {}\n\nexport const store = new Store()',
    },
    { filename: '/src/frontend/services/a/days.ts', code: 'export function dayOf() {\n  return 3\n}' },
    {
      filename: '/src/frontend/features/a/CardLazy.tsx',
      code: "export const CardLazy = uiLazy(async () => (await import('./Card')).Card)",
    },
    {
      filename: '/src/shared/config/a/days.ts',
      code: 'export const DAYS = { most: 3 }',
      options: [{ kind: 'values' }],
    },
    {
      filename: '/src/frontend/components/ui/index.ts',
      code: "export { a } from './a'",
      options: [{ files: ['index'] }],
    },
    {
      filename: '/src/backend/services/a/DayService.ts',
      code: 'export class DayService {}',
      options: [{ suffixes: ['Service'] }],
    },
  ],
  invalid: [
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export function Card() {\n  return <p />\n}\n\nexport function Row() {\n  return <p />\n}',
      errors: [{ messageId: 'second', line: 5 }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export const textOf = () => 1\n\nexport function Card() {\n  return <p />\n}',
      errors: [{ messageId: 'place', line: 1 }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export function Row() {\n  return <p />\n}',
      errors: [{ messageId: 'file' }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'interface Props {\n  a: string\n}\n\nexport function Card(props: Props) {\n  return <p />\n}',
      errors: [{ messageId: 'props', line: 1 }],
    },
    {
      filename: '/src/frontend/features/a/useCard.ts',
      code: 'export function useCard() {}\n\nexport function useRow() {}',
      errors: [{ messageId: 'second', line: 3 }],
    },
    {
      filename: '/src/frontend/services/a/Store.ts',
      code: 'export class Store {}\n\nexport class Other {}',
      errors: [{ messageId: 'second', line: 3 }],
    },
    { filename: '/src/frontend/services/a/days.ts', code: 'const MOST = 3', errors: [{ messageId: 'place' }] },
    {
      filename: '/src/frontend/features/a/CardLazy.tsx',
      code: "export const CardLazy = uiLazy(async () => (await import('./Card')).Card)\n\nexport const RowLazy = uiLazy(async () => (await import('./Row')).Row)",
      errors: [{ messageId: 'second', line: 3 }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'const MOST = 3\n\nexport function Card() {\n  return <p>{MOST}</p>\n}',
      errors: [{ messageId: 'place', line: 1 }],
    },
    {
      filename: '/src/shared/config/a/days.ts',
      code: 'export const dayOf = () => 1',
      options: [{ kind: 'values' }],
      errors: [{ messageId: 'place' }],
    },
    {
      filename: '/src/frontend/services/a/days.ts',
      code: 'export function useDay() {}',
      errors: [{ messageId: 'place' }],
    },
    { filename: '/src/frontend/services/a/days.ts', code: 'export class Day {}', errors: [{ messageId: 'file' }] },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export interface CardProps {\n  a: string\n}\n\nexport function Card(props: CardProps) {\n  return <p />\n}',
      errors: [{ messageId: 'shown', line: 1 }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export function Card(props: CardProps) {\n  return <p />\n}\n\ninterface CardProps {\n  a: string\n}',
      errors: [{ messageId: 'first', line: 5 }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export const Card = () => <p />',
      errors: [{ messageId: 'arrow' }],
    },
    {
      filename: '/src/frontend/services/a/Store.ts',
      code: 'export class Store {}\n\nexport const kept = new Store()',
      errors: [{ messageId: 'object', line: 3 }],
    },
    {
      filename: '/src/frontend/services/a/Store.ts',
      code: 'export class Store {}\n\nfunction near() {}',
      errors: [{ messageId: 'place', line: 3 }],
    },
    {
      filename: '/src/frontend/services/a/days.ts',
      code: Array.from({ length: 11 }, (_, i) => `export function day${i}() {}`).join('\n'),
      errors: [{ messageId: 'subjects' }],
    },
    {
      filename: '/src/frontend/utils/foods/foodHelpers.ts',
      code: 'export function a() {}',
      errors: [{ messageId: 'drawer' }],
    },
    { filename: '/src/frontend/services/a/days.ts', code: 'start()', errors: [{ messageId: 'place' }] },
    {
      filename: '/src/frontend/features/a/utils.ts',
      code: 'export function a() {}',
      errors: [{ messageId: 'drawer' }],
    },
    {
      filename: '/src/backend/services/a/Day.ts',
      code: 'export class Day {}',
      options: [{ suffixes: ['Service'] }],
      errors: [{ messageId: 'suffix' }],
    },
    {
      filename: '/src/backend/services/a/days.ts',
      code: 'export const dayOf = () => 1',
      options: [{ only: 'class' }],
      errors: [{ messageId: 'only' }],
    },
  ],
})
