import { QueryClientProvider } from '@tanstack/react-query'
import { createElement as draw } from 'react'
import { describe, expect, it as base, vi } from 'vitest'
import { FoodEditor } from '@/frontend/components/foods/editor/FoodEditor'
import { AppContext } from '@/frontend/hooks/app/useApp'
import { queryClient } from '@/frontend/queries/queryClient'
import { emptyDraft } from '@/frontend/utils/foods/foodDraft'
import { translator } from '@/shared/i18n/language/translator'
import { formatOf } from '../../../../plugins/builders/formats'
import { userOf } from '../../../../plugins/builders/users'
import { stubDom } from '../../../../plugins/stubs/dom'
import { stubEngine } from '../../../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('editor', ({ task: _task }) => {
  const dom = stubDom()
  const asked = stubEngine()
  dom.draw(
    draw(
      AppContext.Provider,
      { value: { user: userOf(), t: translator('en'), fmt: formatOf() } },
      draw(
        QueryClientProvider,
        { client: queryClient },
        draw(FoodEditor, {
          first: { ...emptyDraft(), name: 'Oats' },
          purpose: { editId: null, copyOf: null },
          onMade: vi.fn(),
        }),
      ),
    ),
  )
  return {
    asked,
    enterIn(field: string): { from: string | null; to: string | null } {
      const focused = (): string | null => document.activeElement?.getAttribute('aria-label') ?? null
      document.querySelector<HTMLInputElement>(`input[aria-label="${field}"]`)?.focus()
      const from = focused()
      dom.press('Enter')
      return { from, to: focused() }
    },
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Enter in a field of the food editor', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['Name', 'Energy, kcal'],
    ['Energy, kcal', 'Fat, g'],
  ] as const)('goes on from %s to %s and saves nothing', ([field, next], { editor }) => {
    expect(editor.enterIn(field)).toEqual({ from: field, to: next })
    expect(editor.asked).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the last field that is open, and none of a closed part', ({ editor }) => {
    expect(editor.enterIn('Salt, g')).toEqual({ from: 'Salt, g', to: null })
  })
})
