import { fileKind } from '../../../../tooling/eslint/rules/file-kind'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('file-kind, as its folder says', fileKind, {
  valid: [
    {
      filename: '/src/shared/i18n/messages/app/common.ts',
      code: "export const common = { yes: 'Yes' }",
      options: [{ kind: 'values' }],
    },
    {
      filename: '/tooling/commands/serve.ts',
      code: 'async function serve() {}\n\nawait start(serve)',
      options: [{ kind: 'command' }],
    },
    {
      filename: '/tooling/eslint/rules/a.ts',
      code: 'export const a = { create() {} }\n\nfunction near() {}',
      options: [{ kind: 'rule' }],
    },
    {
      filename: '/src/shared/i18n/language/translator.ts',
      code: 'export function translator() {}',
    },
  ],
  invalid: [
    {
      filename: '/src/shared/i18n/messages/food/common.ts',
      code: "export const common = { yes: 'Yes' }",
      options: [{ kind: 'values' }],
      errors: [{ messageId: 'drawer' }],
    },
    {
      filename: '/tooling/commands/serve.ts',
      code: 'async function serve() {}\n\nserve()',
      options: [{ kind: 'command' }],
      errors: [{ messageId: 'start', line: 3 }],
    },
    {
      filename: '/tooling/commands/serve.ts',
      code: 'listen()\n\nawait start(serve)',
      options: [{ kind: 'command' }],
      errors: [{ messageId: 'start', line: 1 }],
    },
  ],
})
