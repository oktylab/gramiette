import { ESLint, type Linter } from 'eslint'
import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { allScopes } from '../../../../tooling/eslint/scopes/all'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('kindOf', { scope: 'file' }, () => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: z.custom<Linter.Config[]>().parse(allScopes()),
  })
  return async (file: string): Promise<unknown> => {
    const config: unknown = await eslint.calculateConfigForFile(file)
    return config instanceof Object && 'rules' in config && config.rules instanceof Object
      ? Object.entries(config.rules).find(([name]) => name === 'own/file-kind')?.[1]
      : null
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a file has to hold', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['src/shared/i18n/language/translator.ts', {}],
    ['src/shared/i18n/messages/app/common.ts', { kind: 'values' }],
    ['src/backend/services/a/AService.ts', { only: 'class', suffixes: ['Service'] }],
    ['tooling/commands/serve.ts', { kind: 'command' }],
    ['tooling/eslint/rules/props.ts', { kind: 'rule' }],
    ['tooling/foods/config/usda.ts', { kind: 'values' }],
    ['tooling/foods/readers/usda.ts', {}],
  ] as const)('%s: %j', async ([file, options], { kindOf }) => {
    expect(await kindOf(file)).toEqual([2, options])
  })
})
