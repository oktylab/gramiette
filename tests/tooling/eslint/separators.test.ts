import separators from '../../../tooling/eslint/separators.mjs'
import { IN_CLASS, LINE, ruleTester } from './ruleTester'

const PAIR = `${LINE}\n${LINE}\n`
const INNER = `${IN_CLASS}\n${IN_CLASS}\n`
const missing = { messageId: 'missing' }
const extra = { messageId: 'extra' }

ruleTester.run('separators', separators, {
  valid: [
    'const LIMIT = 3\n\nexport function only() {}',
    `const a = 1\n\n${PAIR}function first() {}\n\n${PAIR}// why\nfunction second() {}`,
    `import x from 'x'\n\n${PAIR}export class A {\n  x = 1\n\n${INNER}  a() {}\n\n${INNER}  // why\n  get b() { return 1 }\n}`,
    `${PAIR}class A {\n${INNER}  a() {}\n}`,
    `${PAIR}class A {\n${INNER}  a(x: string): void\n  a(x: number): void\n  a() {}\n}`,
    `${PAIR}class A {\n  run = () => {}\n}`,
  ],
  invalid: [
    {
      code: 'function first() {}\nfunction second() {}',
      output: `${PAIR}function first() {}\n\n${PAIR}function second() {}`,
      errors: [missing, missing],
    },
    {
      code: `const a = 1 // one\n// why\nconst first = () => {}\n\n${LINE}\nfunction second() {}`,
      output: `const a = 1 // one\n\n${PAIR}// why\nconst first = () => {}\n\n${PAIR}function second() {}`,
      errors: [missing, missing],
    },
    {
      code: `${PAIR}class A {\n  x = 1\n  a() {}\n\n\n  // why\n  b() {}\n}`,
      output: `${PAIR}class A {\n  x = 1\n\n${INNER}  a() {}\n\n${INNER}  // why\n  b() {}\n}`,
      errors: [missing, missing],
    },
    {
      code: `const a = 1\n\n${PAIR}export function only() {}`,
      output: 'const a = 1\n\nexport function only() {}',
      errors: [extra],
    },
  ],
})
