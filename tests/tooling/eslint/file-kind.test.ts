import fileKind from '../../../tooling/eslint/file-kind.mjs'
import { ruleTester } from './ruleTester'

ruleTester.run('file-kind', fileKind, {
  valid: [
    {
      filename: '/src/features/a/Card.tsx',
      code: `'use client'\nconst MOST = 3\n\ninterface CardProps {\n  a: string\n}\n\nfunction textOf() {\n  return MOST\n}\n\nexport function Card({ a }: CardProps): ReactElement {\n  return <p>{textOf()}</p>\n}`,
    },
    {
      filename: '/src/features/a/useCard.ts',
      code: 'const near = () => 1\n\nexport function useCard() {\n  return near()\n}',
    },
    { filename: '/src/page/a/Store.ts', code: 'export class Store {}\n\nexport const store = new Store()' },
    { filename: '/src/page/a/days.ts', code: 'export const MOST = 3\n\nexport function dayOf() {\n  return MOST\n}' },
    { filename: '/src/i18n/index.ts', code: "export { a } from './a'", options: [{ files: ['index'] }] },
    {
      filename: '/src/services/a/DayService.ts',
      code: 'export class DayService {}',
      options: [{ suffixes: ['Service'] }],
    },
  ],
  invalid: [
    {
      filename: '/src/features/a/Card.tsx',
      code: 'export function Card() {\n  return <p />\n}\n\nexport function Row() {\n  return <p />\n}',
      errors: [{ messageId: 'second', line: 5 }],
    },
    {
      filename: '/src/features/a/Card.tsx',
      code: 'export const textOf = () => 1\n\nexport function Card() {\n  return <p />\n}',
      errors: [{ messageId: 'shown', line: 1 }],
    },
    {
      filename: '/src/features/a/Card.tsx',
      code: 'export function Row() {\n  return <p />\n}',
      errors: [{ messageId: 'file' }],
    },
    {
      filename: '/src/features/a/Card.tsx',
      code: 'interface Props {\n  a: string\n}\n\nexport function Card(props: Props) {\n  return <p />\n}',
      errors: [{ messageId: 'props', line: 1 }],
    },
    {
      filename: '/src/features/a/useCard.ts',
      code: 'export function useCard() {}\n\nexport function useRow() {}',
      errors: [{ messageId: 'second', line: 3 }],
    },
    {
      filename: '/src/page/a/Store.ts',
      code: 'export class Store {}\n\nexport class Other {}',
      errors: [{ messageId: 'second', line: 3 }],
    },
    { filename: '/src/page/a/days.ts', code: 'export function useDay() {}', errors: [{ messageId: 'place' }] },
    { filename: '/src/page/a/days.ts', code: 'export class Day {}', errors: [{ messageId: 'shown' }] },
    { filename: '/src/page/a/days.ts', code: 'start()', errors: [{ messageId: 'place' }] },
    { filename: '/src/features/a/utils.ts', code: 'export const a = 1', errors: [{ messageId: 'drawer' }] },
    {
      filename: '/src/services/a/Day.ts',
      code: 'export class Day {}',
      options: [{ suffixes: ['Service'] }],
      errors: [{ messageId: 'suffix' }],
    },
    {
      filename: '/src/services/a/days.ts',
      code: 'export const dayOf = () => 1',
      options: [{ only: 'class' }],
      errors: [{ messageId: 'only' }],
    },
  ],
})
