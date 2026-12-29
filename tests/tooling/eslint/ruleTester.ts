import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, it } from 'vitest'

RuleTester.describe = describe
RuleTester.it = it

export const LINE = '/'.repeat(120)
/** what stands above a function, and above a method */
export const PAIR = `${LINE}\n${LINE}\n`
export const INNER = `  ${'/'.repeat(118)}\n`.repeat(2)

export const ruleTester = new RuleTester({
  languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
})
