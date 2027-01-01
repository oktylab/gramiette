import { comments } from '../../../../tooling/eslint/rules/comments'
import { LINE, ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('comments', comments, {
  valid: [
    "import a from 'a'\n\na()",
    `${LINE}\n${LINE}\nfunction a() {}\n\n${LINE}\n${LINE}\nfunction b() {}`,
    '// @ts-expect-error a package without types\nimport a from "a"',
    '// prettier-ignore\nconst a = 1',
    "const a = 'https://a.b//c'",
  ],
  invalid: [
    { code: '// What this file is for.\n\nconst a = 1', errors: [{ messageId: 'comment', line: 1 }] },
    { code: "'use client'\n// Log a weight.\nimport a from 'a'", errors: [{ messageId: 'comment', line: 2 }] },
    { code: 'const a = 1 // the 3rd of 5', errors: [{ messageId: 'comment' }] },
    { code: 'interface A {\n  /** kg */\n  last: number\n}', errors: [{ messageId: 'comment', line: 2 }] },
    { code: 'const a = 1\n// ---- writing\nconst b = 2', errors: [{ messageId: 'comment' }] },
    {
      code: '// one\n// two\nconst a = 1',
      errors: [
        { messageId: 'comment', line: 1 },
        { messageId: 'comment', line: 2 },
      ],
    },
  ],
})
