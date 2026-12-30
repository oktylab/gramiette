import { readdirSync } from 'node:fs'
import path from 'node:path'
import vitals from 'eslint-config-next/core-web-vitals'
import next from 'eslint-config-next/typescript'
import { featureImports, layerImports, LAYERS, pageImports, sharedImports, waitImports } from './layers.mjs'
import own from './own.mjs'
import { STRICT, STRICT_TYPED, syntax } from './strict.mjs'
import { TESTS } from './tests.mjs'
import { ROOT } from '../root.mjs'

const FEATURES = readdirSync(path.join(ROOT, 'src/features'))
// Where a colour has to be written out: the browser's own bar, and the logo.
const PAINTED = ['src/app/layout.tsx', 'src/components/**/Mark.tsx']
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
  // The app is files on a phone: there is no server that would make pictures smaller.
  { rules: { '@next/next/no-img-element': 'off' } },
  ...next,
  { plugins: { own }, linterOptions: { reportUnusedDisableDirectives: 'error' } },

  // everywhere
  {
    rules: {
      'import/no-anonymous-default-export': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  { files: ['{src,tests}/**/*.{ts,tsx}', 'tooling/**/*.{ts,mjs}'], rules: { 'own/separators': 'error' } },
  { files: ['src/services/**/*.ts'], rules: { 'own/transaction-scope': 'error' } },
  { files: SCREENS, rules: { 'own/written-text': 'error' } },
  { files: ['src/{app,components,features,page}/**/*.{ts,tsx}'], rules: { 'own/one-thing': 'error' } },
  // a sum is read as people type it, with any dash for a minus
  { files: ['src/**/*.{ts,tsx}'], ignores: ['src/rules/sum.ts'], rules: { 'own/no-dash': 'error' } },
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
  { files: ['src/{rules,config}/**/*.ts'], rules: { 'own/comments': ['error', { most: 6 }] } },
  {
    files: ['src/{services,repositories,components}/**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-magic-numbers': ['error', { ignore: [0, 1, 2, 100, -1] }] },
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
    rules: imports([...layerImports('features'), ...featureImports(name), ...waitImports, ...pageImports]),
  })),
  {
    files: ['src/components/**/*.{ts,tsx}'],
    ignores: ['src/components/{ui,shell}/**'],
    rules: imports([...layerImports('components'), ...sharedImports, ...waitImports, ...pageImports]),
  },
  {
    files: ['src/components/ui/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/page/PageLink.tsx'],
    rules: imports([...layerImports('components'), ...sharedImports, ...pageImports]),
  },
]
