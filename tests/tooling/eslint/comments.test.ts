import comments from '../../../tooling/eslint/comments.mjs'
import { LINE, ruleTester } from './ruleTester'

ruleTester.run('comments', comments, {
  valid: [
    "import a from 'a'\n\n// The new format is young: when it breaks, the old one still knows most products.\na()",
    '// People weigh themselves after waking.\nconst MORNING = 4',
    `${LINE}\n${LINE}\n// Why this one.\nfunction a() {}\n\n${LINE}\n${LINE}\nfunction b() {}`,
    '// Origin: OpenNutriTracker, GPL-3.0. The last figure of a serving counts.\n\nimport a from "a"',
    'interface Props {\n  /** kg */\n  last: number\n}',
    'const PROVIDER = {\n  /** a minute */\n  most: 15,\n}',
    'const colour = 1 // the 3rd of 5, 3 - 2',
    { code: '// one\n// two\n// three\n// four\nconst a = 1', options: [{ most: 6 }] },
  ],
  invalid: [
    { code: "// Body weight, one value a day.\nimport a from 'a'", errors: [{ messageId: 'header' }] },
    { code: "'use client'\n// Log a weight.\nimport a from 'a'", errors: [{ messageId: 'header' }] },
    { code: '// What this file is for.\n\nconst a = 1', errors: [{ messageId: 'header' }] },
    { code: 'const a = 1\n// ---- writing\nconst b = 2', errors: [{ messageId: 'banner' }] },
    { code: 'const a = 1\n// ======\nconst b = 2', errors: [{ messageId: 'banner' }] },
    { code: 'const a = 1\n// see src/lib/energy\nconst b = 2', errors: [{ messageId: 'stale' }] },
    { code: 'const a = 1\n// as in model.ts\nconst b = 2', errors: [{ messageId: 'stale' }] },
    { code: 'const a = 1\n// the title slid away (#53)\nconst b = 2', errors: [{ messageId: 'stale' }] },
    { code: 'const a = 1\n// since 0.3.3 it is gone\nconst b = 2', errors: [{ messageId: 'stale' }] },
    { code: 'const a = 1\n// asked by @somebody\nconst b = 2', errors: [{ messageId: 'person' }] },
    {
      code: 'interface A {\n  /** @deprecated icons have no colour */\n  tint: string\n}',
      errors: [{ messageId: 'deprecated' }],
    },
    { code: '// one\n// two\n// three\n// four\nconst a = 1', errors: [{ messageId: 'long' }] },
    { code: '/** What it does. */\nfunction a() {}', errors: [{ messageId: 'block' }] },
  ],
})
