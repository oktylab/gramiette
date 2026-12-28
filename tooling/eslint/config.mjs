import { readdirSync } from 'node:fs'
import path from 'node:path'
import vitest from '@vitest/eslint-plugin'
import vitals from 'eslint-config-next/core-web-vitals'
import next from 'eslint-config-next/typescript'
import { featureImports, layerImports, LAYERS, sharedImports } from './layers.mjs'
import own from './own.mjs'
import { STRICT, STRICT_TYPED, syntax } from './strict.mjs'
import { ROOT } from '../root.mjs'

const FEATURES = readdirSync(path.join(ROOT, 'src/features'))
// Where a colour has to be written out: the browser's own bar, and the logo.
const PAINTED = ['src/app/layout.tsx', 'src/components/**/Logo.tsx']
const SCREENS = ['src/{app,features,components}/**/*.tsx']

const CLASSES = {
  services: { files: ['src/services/**/*.ts'], suffixes: ['Service'] },
  // a memory keeps what a repository found, for longer than one request
  repositories: { files: ['src/repositories/**/*.ts'], suffixes: ['Repository', 'Memory'] },
}

const imports = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] })

export default [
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
  { plugins: { own }, linterOptions: { reportUnusedDisableDirectives: 'error' } },

  // everywhere
  {
    rules: {
      'import/no-anonymous-default-export': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  { files: ['src/**/*.{ts,tsx}', 'tooling/**/*.{ts,mjs}'], rules: { 'own/separators': 'error' } },
  { files: ['src/services/**/*.ts'], rules: { 'own/transaction-scope': 'error' } },
  { files: SCREENS, rules: { 'own/written-text': 'error' } },
  { files: ['src/app/**/page.tsx'], rules: { 'max-lines': ['error', { max: 15 }] } },
  { files: ['src/components/**/*.{ts,tsx}'], rules: imports(sharedImports) },
  {
    files: ['tests/**/*.test.ts'],
    plugins: { vitest },
    rules: {
      'vitest/no-disabled-tests': 'error',
      'vitest/no-focused-tests': 'error',
      'vitest/warn-todo': 'error',
      'vitest/no-identical-title': 'error',
      'vitest/expect-expect': ['error', { assertFunctionNames: ['expect*', 'assert*', 'refuses'] }],
    },
  },
  { files: ['src/**/*.{ts,tsx}', 'tooling/**/*.mjs'], rules: STRICT },
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: ROOT } },
    rules: STRICT_TYPED,
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...syntax({ stateless: true })] },
  },
  {
    files: SCREENS,
    ignores: PAINTED,
    rules: { 'no-restricted-syntax': ['error', ...syntax({ stateless: true, painted: false })] },
  },
  { files: ['src/**/*.tsx'], rules: { 'max-lines-per-function': ['error', { max: 80, skipBlankLines: true }] } },
  { files: ['src/{rules,config}/**/*.ts'], rules: { 'own/comments': ['error', { most: 6 }] } },
  {
    files: ['src/{services,repositories,components}/**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-magic-numbers': ['warn', { ignore: [0, 1, 2, 100, -1] }] },
  },
  ...Object.values(CLASSES).map(({ files, suffixes }) => ({
    files,
    rules: { 'own/class-file': ['error', { suffixes }] },
  })),
  ...LAYERS.map((layer) => ({
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: imports(layerImports(layer)),
  })),
  ...FEATURES.map((name) => ({
    files: [`src/features/${name}/**/*.{ts,tsx}`],
    rules: imports([...layerImports('features'), ...featureImports(name)]),
  })),
]
