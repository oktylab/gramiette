import type { TSESLint } from '@typescript-eslint/utils'
import vitest from '@vitest/eslint-plugin'
import { AT_THE_EDGE, CLOCK, COUNTING_MATCHERS, TRY, WEAK_MATCHERS } from '../config/tests'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Config = TSESLint.FlatConfig.Config

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function testScopes(): Config[] {
  return [
    {
      files: ['tests/**/*.ts'],
      ignores: ['tests/plugins/conventions/**', 'tests/sim/**'],
      rules: { 'no-restricted-syntax': ['error', CLOCK] },
    },
    {
      files: ['tests/**/*.test.ts'],
      plugins: { vitest },
      settings: { vitest: { vitestImports: [/plugins\/it(\/\w+)?$/, /\.it$/] } },
      rules: {
        'vitest/no-disabled-tests': 'error',
        'vitest/no-focused-tests': 'error',
        'vitest/warn-todo': 'error',
        'vitest/no-identical-title': 'error',
        'vitest/require-top-level-describe': 'error',
        'vitest/max-nested-describe': ['error', { max: 1 }],
        'vitest/consistent-test-it': ['error', { fn: 'it' }],
        'vitest/prefer-hooks-on-top': 'error',
        'vitest/prefer-hooks-in-order': 'error',
        'vitest/no-duplicate-hooks': 'error',
        'vitest/expect-expect': ['error', { assertFunctionNames: ['expect*', 'assert*', 'refuses'] }],
        'vitest/require-to-throw-message': 'error',
        'vitest/valid-expect': ['error', { maxArgs: 2 }],
        'vitest/no-conditional-in-test': 'error',
        'vitest/no-conditional-expect': 'error',
        'no-restricted-syntax': ['error', TRY, CLOCK],
        'vitest/no-restricted-matchers': ['error', { ...WEAK_MATCHERS, ...COUNTING_MATCHERS }],
      },
    },
    { files: [...AT_THE_EDGE], rules: { 'vitest/no-restricted-matchers': ['error', WEAK_MATCHERS] } },
  ]
}
