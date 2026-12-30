import { readdirSync } from 'node:fs'
import path from 'node:path'
import vitals from 'eslint-config-next/core-web-vitals'
import next from 'eslint-config-next/typescript'
import {
  familyImports,
  featureImports,
  layerImports,
  LAYERS,
  pageImports,
  sharedImports,
  waitImports,
} from './layers.mjs'
import own from './own.mjs'
import { STRICT, STRICT_TYPED, syntax } from './strict.mjs'
import { STRUCTURE } from './structure.mjs'
import { TESTS } from './tests.mjs'
import { ROOT } from '../root.mjs'

const FEATURES = readdirSync(path.join(ROOT, 'src/features'))
const PAINTED = ['src/app/layout.tsx', 'src/components/**/Mark.tsx']
const SCREENS = ['src/{app,features,components}/**/*.tsx']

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
  { rules: { '@next/next/no-img-element': 'off' } },
  ...next,
  { plugins: { own }, linterOptions: { reportUnusedDisableDirectives: 'error' } },

  {
    rules: {
      'import/no-anonymous-default-export': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['{src,tests}/**/*.{ts,tsx}', 'tooling/**/*.{ts,mjs}'],
    rules: { 'own/separators': 'error', 'own/comments': 'error' },
  },
  { files: ['src/services/**/*.ts'], rules: { 'own/transaction-scope': 'error' } },
  { files: SCREENS, rules: { 'own/written-text': 'error' } },
  ...STRUCTURE,
  { files: ['src/**/*.{ts,tsx}'], ignores: ['src/components/ui/amount/sum.ts'], rules: { 'own/no-dash': 'error' } },
  { files: ['src/app/**/page.tsx'], rules: { 'max-lines': ['error', { max: 15 }] } },
  { files: ['src/components/**/*.{ts,tsx}'], rules: imports(sharedImports) },
  ...TESTS,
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
  {
    files: ['src/{services,repositories,components}/**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-magic-numbers': ['error', { ignore: [0, 1, 2, 10, 100, 1000, -1] }] },
  },
  ...LAYERS.map((layer) => ({
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: imports(layerImports(layer)),
  })),
  ...FEATURES.map((name) => ({
    files: [`src/features/${name}/**/*.{ts,tsx}`],
    rules: imports([
      ...layerImports('features'),
      ...featureImports(name),
      ...familyImports,
      ...waitImports,
      ...pageImports,
    ]),
  })),
  {
    files: ['src/components/**/*.{ts,tsx}'],
    ignores: ['src/components/{ui,shell,charts}/**'],
    rules: imports([...layerImports('components'), ...sharedImports, ...familyImports, ...waitImports, ...pageImports]),
  },
  {
    files: ['src/components/ui/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/page/PageLink.tsx'],
    rules: imports([...layerImports('components'), ...sharedImports, ...pageImports]),
  },
]
