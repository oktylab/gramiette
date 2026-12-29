import separators from '../../../tooling/eslint/separators.mjs'
import { INNER, LINE, PAIR, ruleTester } from './ruleTester'

ruleTester.run('separators', separators, {
  valid: [
    'const LIMIT = 3\n\nexport function only() {}',
    `const a = 1\n\n${PAIR}function first() {}\n\n${PAIR}// why\nfunction second() {}`,
    `import x from 'x'\n\n${PAIR}export class A {\n  x = 1\n\n${INNER}  a() {}\n\n${INNER}  // why\n  get b() { return 1 }\n}`,
    `${PAIR}class A {\n${INNER}  a() {}\n}`,
    `${PAIR}class A {\n${INNER}  a(x: string): void\n  a(x: number): void\n  a() {}\n}`,
    `${PAIR}class A {\n  run = () => {}\n}`,
    { filename: 'a.test.ts', code: `${PAIR}describe('a', () => {\n${INNER}  it('b', () => {})\n})` },
    "describe('a', () => {\n  it('b', () => {})\n})",
  ],
  invalid: [
    {
      code: 'function first() {}\nfunction second() {}',
      output: `${PAIR}function first() {}\n\n${PAIR}function second() {}`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }],
    },
    {
      code: `const a = 1 // one\n// why\nconst first = () => {}\n\n${LINE}\nfunction second() {}`,
      output: `const a = 1 // one\n\n${PAIR}// why\nconst first = () => {}\n\n${PAIR}function second() {}`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }],
    },
    {
      code: `${PAIR}class A {\n  x = 1\n  a() {}\n\n\n  // why\n  b() {}\n}`,
      output: `${PAIR}class A {\n  x = 1\n\n${INNER}  a() {}\n\n${INNER}  // why\n  b() {}\n}`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }],
    },
    {
      code: `const a = 1\n\n${PAIR}export function only() {}`,
      output: 'const a = 1\n\nexport function only() {}',
      errors: [{ messageId: 'extra' }],
    },
    {
      filename: 'a.test.ts',
      code: "describe('a', () => {\n  beforeEach(() => {})\n  it.each([1])('b', () => {})\n})",
      output: `${PAIR}describe('a', () => {\n${INNER}  beforeEach(() => {})\n\n${INNER}  it.each([1])('b', () => {})\n})`,
      errors: [{ messageId: 'missing' }, { messageId: 'missing' }, { messageId: 'missing' }],
    },
  ],
})
