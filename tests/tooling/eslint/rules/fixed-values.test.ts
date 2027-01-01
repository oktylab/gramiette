import { fixedValues } from '../../../../tooling/eslint/rules/fixed-values'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.typed('fixed-values', fixedValues, {
  valid: [
    'export const PACE = 3',
    "export const PACE = { least: 1, names: ['slow', 'fast'], at: { most: 9 } } as const",
    "import type { Fixed } from '@/shared/core/fixed'\nexport const PACE: Fixed<Record<string, number[]>> = { slow: [1] }",
    'export const WORD = /^slow$/i\nexport const pace = (kmh: number): boolean => kmh > 3',
    "import type { Linter } from 'eslint'\nexport const RULES: Linter.RulesRecord = { eqeqeq: 'error' }",
    'function f() { const PACE = { least: 1 }\nreturn PACE }',
  ],
  invalid: [
    { code: 'export const PACE = { least: 1 }', messageId: 'changes', names: ['PACE'] },
    { code: 'const PACE = [1, 2]\nexport const LEAST = PACE[0]', messageId: 'changes', names: ['PACE'] },
    { code: 'export const PACE: Record<string, number> = { slow: 1 }', messageId: 'changes', names: ['PACE'] },
    {
      code: 'export const PACE: Readonly<Record<string, number[]>> = { slow: [1] }',
      messageId: 'changes',
      names: ['PACE'],
    },
    {
      code: 'const least = { slow: 1 }\nexport const PACE = { least } as const',
      messageId: 'changes',
      names: ['least', 'PACE'],
    },
  ],
})
