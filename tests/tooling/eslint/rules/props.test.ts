import { props } from '../../../../tooling/eslint/rules/props'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('props', props, {
  valid: [
    {
      filename: '/src/frontend/features/a/Chips.tsx',
      code: 'interface ChipsProps<T> {\n  picked: T\n}\n\nexport function Chips<T extends string>(props: ChipsProps<T>) {\n  return <p />\n}',
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'interface CardProps {}\n\nexport function Card(_props: CardProps) {\n  return <p />\n}',
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'interface CardProps {\n  isOpen: boolean\n  onPick: (id: string) => void\n  textOf: () => string\n}\n\nexport function Card({ isOpen }: CardProps) {\n  return <UiCard />\n}',
    },
    {
      filename: '/src/frontend/components/ui/sheet/SheetHead.tsx',
      code: 'interface SheetHeadProps {}\n\nexport function SheetHead(_props: SheetHeadProps) {\n  return <UiSheet><input /></UiSheet>\n}',
    },
  ],
  invalid: [
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export function Card() {\n  return <p />\n}',
      errors: [{ messageId: 'props' }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'export function Card({ a }: { a: string }) {\n  return <p />\n}',
      errors: [{ messageId: 'props' }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'interface CardProps {}\n\nexport function Card({ a }: Pick<CardProps, "a">) {\n  return <p />\n}',
      errors: [{ messageId: 'props' }],
    },
    ...(
      [
        ['open?: boolean', 'boolean'],
        ['picked: () => void', 'event'],
        ['onText: () => string', 'answer'],
        ['onChoose: (id: string) => void', 'word'],
        ['className: string', 'look'],
      ] as const
    ).map(([member, messageId]) => ({
      filename: '/src/frontend/features/a/Card.tsx',
      code: `interface CardProps {\n  ${member}\n}\n\nexport function Card(_props: CardProps) {\n  return <p />\n}`,
      errors: [{ messageId, line: 2 }],
    })),
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: `interface CardProps {\n${Array.from({ length: 11 }, (_, i) => `  p${i}: string`).join('\n')}\n}\n\nexport function Card(_props: CardProps) {\n  return <p />\n}`,
      errors: [{ messageId: 'many' }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'interface CardProps {}\n\nexport function Card(_props: CardProps) {\n  return <UiSheet />\n}',
      errors: [{ messageId: 'draws' }],
    },
    {
      filename: '/src/frontend/features/a/Card.tsx',
      code: 'interface CardProps {}\n\nexport function Card(_props: CardProps) {\n  return <p><input /></p>\n}',
      errors: [{ messageId: 'control' }],
    },
  ],
})
