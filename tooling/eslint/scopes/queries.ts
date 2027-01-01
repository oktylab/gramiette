import type { TSESLint } from '@typescript-eslint/utils'
import query from '@tanstack/eslint-plugin-query'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const queryScopes = (): TSESLint.FlatConfig.Config[] => [
  ...query.configs['flat/recommended-strict'].map((config) => ({
    ...config,
    files: ['{src,tests,tooling}/**/*.{ts,tsx}'],
  })),
  { files: ['src/frontend/queries/*.ts'], rules: { 'max-params': ['error', 6] } },
]
