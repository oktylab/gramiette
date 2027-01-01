import type { TSESLint } from '@typescript-eslint/utils'
import tailwind from 'eslint-plugin-better-tailwindcss'
import { CLASS_RULES, CLASS_SETTINGS } from '../config/classes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function classScopes(): TSESLint.FlatConfig.Config[] {
  process.env.SYNCKIT_TIMEOUT ??= '120000'
  return [
    {
      files: ['src/{app,frontend}/**/*.{ts,tsx}'],
      plugins: { 'better-tailwindcss': tailwind },
      settings: { 'better-tailwindcss': CLASS_SETTINGS },
      rules: CLASS_RULES,
    },
  ]
}
