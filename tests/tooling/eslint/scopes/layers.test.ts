import { ESLint, type Linter } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { layerScopes } from '../../../../tooling/eslint/scopes/layers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('refusals', { scope: 'file' }, () => {
  const language = {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { '@typescript-eslint': tseslint.plugin },
  }
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: z.custom<Linter.Config[]>().parse([language, ...layerScopes()]),
  })
  return async (file: string, code: string): Promise<string> => {
    const results = await eslint.lintText(`${code}\n`, { filePath: file })
    return results.flatMap(({ messages }) => messages.map(({ message }) => message)).join(' ')
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a file may not take from another', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['src/frontend/features/today/components/page/A.tsx', "import { lazy } from 'react'", 'uiLazy'],
    ['src/frontend/components/ui/wait/A.tsx', "import { lazy } from 'react'", 'uiLazy'],
    ['src/frontend/services/ui/a.ts', "import { lazy } from 'react'", 'uiLazy'],
    ['src/app/a.tsx', "import { lazy } from 'react'", 'uiLazy'],
    ['src/frontend/features/setup/services/A.ts', "import { UI_REEL } from '@/frontend/config/ui/ui'", 'uiEmojis.ts'],
    [
      'src/frontend/features/setup/components/A.tsx',
      "import { UI_REEL } from '@/frontend/config/ui/ui'",
      'uiEmojis.ts',
    ],
  ] as const)('refuses in %s: %s', async ([file, code, instead], { refusals }) => {
    expect(await refusals(file, code)).toContain(instead)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['src/frontend/services/ui/uiLazy.ts', "import { createElement, use } from 'react'"],
    ['src/frontend/features/setup/services/A.ts', "import type { UI_REEL } from '@/frontend/config/ui/ui'"],
    ['src/frontend/features/setup/services/A.ts', "import { UI_EMOJI_MOVE } from '@/frontend/config/ui/uiEmojis'"],
    ['src/frontend/features/today/services/A.ts', "import { UI_REEL } from '@/frontend/config/ui/ui'"],
  ] as const)('has nothing in %s against %s', async ([file, code], { refusals }) => {
    expect(await refusals(file, code)).toBe('')
  })
})
