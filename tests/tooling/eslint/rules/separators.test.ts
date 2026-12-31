import { separators } from '../../../../tooling/eslint/rules/separators'
import { INNER, LINE, PAIR, ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('separators', separators, {
  valid: [
    `import x from 'x'\n\n${PAIR}export function only() {}`,
    `${PAIR}const one = () => 1\nconst two = () => 2\n\n${PAIR}// why\nfunction second() {}`,
    `import x from 'x'\n\n${PAIR}export class A {\n  x = 1\n\n${INNER}  a() {}\n\n${INNER}  // why\n  get b() { return 1 }\n}`,
    `${PAIR}class A {\n${INNER}  a(x: string): void\n  a(x: number): void\n  a() {}\n}`,
    `${PAIR}abstract class A {\n${INNER}  abstract a(): string\n\n  abstract b(): string\n}`,
    `${PAIR}export const A = z.object({\n  a: 1,\n})\nexport type A = z.infer<typeof A>\n\n${PAIR}export const b = 1`,
    `${PAIR}export { a } from './a'\nexport {\n  b,\n} from './b'`,
    `'use client'\nimport x from 'x'`,
    { filename: 'a.test.ts', code: `${PAIR}describe('a', () => {\n${INNER}  it('b', () => {\n    c()\n  })\n})` },
  ],
  invalid: [
    {
      code: 'function first() {}\nfunction second() {}',
      output: `${PAIR}function first() {}\n\n${PAIR}function second() {}`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }],
    },
    {
      code: `import x from 'x'\n// why\nconst first = () => {}\n\n${LINE}\nfunction second() {}`,
      output: `import x from 'x'\n\n${PAIR}// why\nconst first = () => {}\n\n${PAIR}function second() {}`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }],
    },
    {
      code: `${PAIR}class A {\n  x = 1\n  a() {}\n\n\n  // why\n  b() {}\n}`,
      output: `${PAIR}class A {\n  x = 1\n\n${INNER}  a() {}\n\n${INNER}  // why\n  b() {}\n}`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }],
    },
    {
      code: `${PAIR}const a = 1\n\n${PAIR}const b = 2`,
      output: `${PAIR}const a = 1\n\nconst b = 2`,
      errors: [{ messageId: 'extra' }],
    },
    {
      filename: 'a.test.ts',
      code: "describe('a', () => {\n  beforeEach(() => {\n    c()\n  })\n  it.each([1])('b', () => {\n    c()\n  })\n})",
      output: `${PAIR}describe('a', () => {\n${INNER}  beforeEach(() => {\n    c()\n  })\n\n${INNER}  it.each([1])('b', () => {\n    c()\n  })\n})`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }, { messageId: 'missing' }],
    },
  ],
})
