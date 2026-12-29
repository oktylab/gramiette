import vitest from '@vitest/eslint-plugin'

// What lies outside the app: a service, the phone, its disk, the data of an older version, a build script.
const BOUNDARY = ['tests/{clients,models,tooling,page/native,entrypoints/worker}/**/*.test.ts']
const BY_HAND = 'It passes for many wrong answers too: write out the value it has to be.'
const WEAK = {
  toBeTruthy: BY_HAND,
  toBeFalsy: BY_HAND,
  toBeDefined: BY_HAND,
  toMatchSnapshot: 'Nobody wrote it: write out what the reader has to see.',
  toMatchInlineSnapshot: 'Nobody wrote it: write out what the reader has to see.',
  toMatchFileSnapshot: 'Nobody wrote it: write out what the reader has to see.',
  toThrowErrorMatchingSnapshot: 'Name the error with toThrow().',
  toThrowErrorMatchingInlineSnapshot: 'Name the error with toThrow().',
}
const COUNTED = 'How often a part of the app is called is its own business: check what comes of it.'

const CLOCK = {
  selector:
    'NewExpression[callee.name="Date"][arguments.length=0], CallExpression[callee.object.name="Date"][callee.property.name="now"]',
  message: 'All tests run on TODAY of tests/plugins/clock.ts: use that, or set the clock with vi.setSystemTime(…).',
}
const SYNTAX = [{ selector: 'TryStatement', message: 'Say what is thrown: await expect(…).rejects.toThrow(…).' }, CLOCK]

const matchers = (more = {}) => ({ 'vitest/no-restricted-matchers': ['error', { ...WEAK, ...more }] })

export const TESTS = [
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
      // one group is one behaviour, as a class of tests: what it needs first, then its tests
      'vitest/require-top-level-describe': 'error',
      'vitest/max-nested-describe': ['error', { max: 1 }],
      'vitest/consistent-test-it': ['error', { fn: 'it' }],
      'vitest/prefer-hooks-on-top': 'error',
      'vitest/prefer-hooks-in-order': 'error',
      'vitest/no-duplicate-hooks': 'error',
      'vitest/expect-expect': ['error', { assertFunctionNames: ['expect*', 'assert*', 'refuses'] }],
      'vitest/require-to-throw-message': 'error',
      // an expect without its matcher checks nothing
      'vitest/valid-expect': ['error', { maxArgs: 2 }],
      'vitest/no-conditional-in-test': 'error',
      'vitest/no-conditional-expect': 'error',
      'no-restricted-syntax': ['error', ...SYNTAX],
      ...matchers({ toHaveBeenCalledTimes: COUNTED, toHaveBeenCalledOnce: COUNTED }),
    },
  },
  { files: BOUNDARY, rules: matchers() },
]
