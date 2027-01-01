import type { TSESLint } from '@typescript-eslint/utils'
import vitals from 'eslint-config-next/core-web-vitals'
import next from 'eslint-config-next/typescript'
import { ROOT } from '../../system/config/paths'
import { LOOKS } from '../config/classes'
import { FIXED_FILES } from '../config/fixedValues'
import { LINES, STRICT, STRICT_TYPED } from '../config/strict'
import { PAINTED } from '../config/structure'
import { BUTTONS, COLOUR, COLUMNS, DATA, DRESS, FORM, MARKS, STATE } from '../config/syntax'
import { accessScopes } from './access'
import { classScopes } from './classes'
import { layerScopes } from './layers'
import { ownPlugin } from './own'
import { queryScopes } from './queries'
import { structureScopes } from './structure'
import { testScopes } from './tests'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Config = TSESLint.FlatConfig.Config

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const allScopes = (): Config[] => [
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      '.build/**',
      'out/**',
      'public/**',
      'mobile/**',
      '**/*.gen.{ts,tsx}',
      'next-env.d.ts',
    ],
  },
  ...vitals,
  ...next,
  { plugins: { own: ownPlugin() }, linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    rules: {
      '@next/next/no-img-element': 'off',
      'import/no-anonymous-default-export': 'off',
      'import/no-duplicates': ['error', { 'prefer-inline': true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['{src,tests,tooling}/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: ROOT } },
    rules: { 'own/separators': 'error', 'own/comments': 'error', ...STRICT_TYPED },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'tooling/**/*.ts'],
    rules: { ...STRICT, '@typescript-eslint/unbound-method': 'error' },
  },
  ...structureScopes(),
  ...testScopes(),
  ...accessScopes(),
  ...sourceScopes(),
  ...sizeScopes(),
  ...syntaxScopes(),
  ...classScopes(),
  ...layerScopes(),
  ...queryScopes(),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sourceScopes(): Config[] {
  return [
    { files: ['src/backend/services/**/*.ts'], rules: { 'own/transaction-scope': 'error' } },
    { files: ['src/{app,frontend}/**/*.tsx'], rules: { 'own/written-text': 'error' } },
    { files: ['src/frontend/**/*.tsx'], rules: { 'own/props': 'error' } },
    { files: [...FIXED_FILES], ignores: ['**/*.gen.ts'], rules: { 'own/fixed-values': 'error' } },
    { files: ['src/frontend/**/*.{ts,tsx}'], rules: { 'react/hook-use-state': 'error' } },
    {
      files: ['src/**/*.{ts,tsx}'],
      ignores: ['src/frontend/utils/ui/uiSum.ts'],
      rules: { 'own/no-dash': 'error' },
    },
    {
      files: ['src/backend/{services,repositories}/**/*.ts'],
      rules: { '@typescript-eslint/no-magic-numbers': ['error', { ignore: [0, 1, 2, 10, 100, 1000, -1] }] },
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sizeScopes(): Config[] {
  const values = ['src/**/config/**/*.ts', 'src/shared/i18n/messages/**/*.ts', 'tooling/**/config/*.ts']
  return [
    { files: ['src/**/*.tsx'], rules: { 'max-lines': ['error', { ...LINES, max: 150 }] } },
    { files: ['src/app/**/page.tsx'], rules: { 'max-lines': ['error', { ...LINES, max: 15 }] } },
    { files: values, rules: { 'max-lines': 'off' } },
    { files: ['src/**/*.tsx'], rules: { 'max-lines-per-function': ['error', { max: 80, skipBlankLines: true }] } },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function syntaxScopes(): Config[] {
  return [
    {
      files: ['src/**/*.{ts,tsx}', 'tooling/**/*.ts'],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE] },
    },
    {
      files: ['src/backend/**/*.ts'],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, ...COLUMNS, MARKS] },
    },
    {
      files: ['src/backend/core/jsonColumns.ts'],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, MARKS] },
    },
    {
      files: ['src/backend/core/Repository.ts'],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, ...COLUMNS] },
    },
    {
      files: ['src/{app,frontend}/**/*.{ts,tsx}'],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, ...DATA, ...LOOKS] },
    },
    {
      files: ['src/{app,frontend}/**/*.tsx'],
      ignores: [...PAINTED],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, ...DATA, ...LOOKS, COLOUR] },
    },
    {
      files: ['src/frontend/features/**/*.tsx'],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, ...DATA, ...LOOKS, ...BUTTONS] },
    },
    {
      files: ['src/frontend/features/**/*.tsx'],
      ignores: [...PAINTED],
      rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, ...DATA, ...LOOKS, ...BUTTONS, COLOUR] },
    },
    { files: ['src/app/**/*.tsx'], rules: { 'no-restricted-syntax': ['error', ...FORM, ...STATE, DRESS] } },
  ]
}
