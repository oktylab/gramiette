import oneThing from '../../../tooling/eslint/one-thing.mjs'
import { ruleTester } from './ruleTester'

ruleTester.run('one-thing', oneThing, {
  valid: [
    {
      code: `interface CardProps { title: string }
        export function Card({ title }: CardProps): ReactElement { return <p>{title}</p> }`,
      filename: 'src/components/ui/page/Card.tsx',
    },
    { code: 'export function useDay(): Day { return read() }', filename: 'src/page/useDay.ts' },
    { code: 'export const WIDTH = 24', filename: 'src/components/charts/BarChart.const.ts' },
    // a file without a component or a hook has rules of its own
    {
      code: 'const STEP = 5\nexport function nextStep(n: number): number { return n + STEP }',
      filename: 'src/a/nextStep.ts',
    },
    {
      code: 'export const metadata = {}\nexport default function Page(): ReactElement { return <p /> }',
      filename: '/a/src/app/page.tsx',
    },
  ],
  invalid: [
    {
      code: 'const GAP = 2\nexport function Card(): ReactElement { return <p>{GAP}</p> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'constant', data: { thing: 'component', name: 'GAP', base: 'Card' } }],
    },
    {
      code: 'function wide(): number { return 2 }\nexport function Card(): ReactElement { return <p>{wide()}</p> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'function' }],
    },
    {
      code: 'export function Card(): ReactElement { return <Row /> }\nfunction Row(): ReactElement { return <p /> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'second' }],
    },
    {
      code: 'export function Row(): ReactElement { return <p /> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'file' }],
    },
    {
      code: 'interface Props { a: string }\nexport function Card({ a }: Props): ReactElement { return <p>{a}</p> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'props' }],
    },
    {
      code: 'export function Card(): ReactNode { return <p /> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'answer' }],
    },
    {
      code: 'export function Card(): ReactElement { const row = (a: string): ReactElement => <p>{a}</p>; return row("a") }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'piece' }],
    },
    {
      code: 'export function Card(): ReactElement { useA(); useB(); useC(); useD(); useE(); useF(); useG(); useH(); return <p /> }',
      filename: 'Card.tsx',
      errors: [{ messageId: 'hooks' }],
    },
    {
      code: 'const MS = 5\nexport function useDay(): number { return MS }',
      filename: 'useDay.ts',
      errors: [{ messageId: 'constant' }],
    },
    {
      code: 'export const gap = (n: number): number => n',
      filename: 'Card.const.ts',
      errors: [{ messageId: 'value' }],
    },
  ],
})
