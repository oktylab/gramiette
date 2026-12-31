import type { TSESLint } from '@typescript-eslint/utils'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const LINES = { skipBlankLines: true, skipComments: true } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const STRICT: TSESLint.FlatConfig.Rules = {
  'react/no-multi-comp': ['error', { ignoreStateless: false }],
  'max-lines': ['error', { ...LINES, max: 200 }],
  'max-lines-per-function': ['error', { max: 60, skipBlankLines: true }],
  'max-depth': ['error', 3],
  'max-params': ['error', 4],
  complexity: ['error', 15],
  'no-nested-ternary': 'error',
  'no-sequences': ['error', { allowInParentheses: false }],
  'one-var': ['error', 'never'],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const STRICT_TYPED: TSESLint.FlatConfig.Rules = {
  '@typescript-eslint/no-empty-object-type': ['error', { allowWithName: 'Props$' }],
  '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
  '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-misused-promises': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-unnecessary-condition': 'error',
  '@typescript-eslint/no-unnecessary-type-assertion': 'error',
  '@typescript-eslint/no-unsafe-argument': 'error',
  '@typescript-eslint/no-unsafe-assignment': 'error',
  '@typescript-eslint/no-unsafe-call': 'error',
  '@typescript-eslint/no-unsafe-member-access': 'error',
  '@typescript-eslint/no-unsafe-return': 'error',
  '@typescript-eslint/switch-exhaustiveness-check': 'error',
  '@typescript-eslint/member-ordering': [
    'error',
    {
      default: [
        'static-field',
        'instance-field',
        'constructor',
        ['public-static-method', 'public-get', 'public-set', 'public-method'],
        ['protected-get', 'protected-set', 'protected-method'],
        ['private-get', 'private-set', 'private-method', '#private-method'],
      ],
    },
  ],
}
