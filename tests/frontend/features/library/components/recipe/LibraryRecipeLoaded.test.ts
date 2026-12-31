import { QueryClientProvider } from '@tanstack/react-query'
import { createElement as draw } from 'react'
import { describe, expect, it } from 'vitest'
import { UiWaiting } from '@/frontend/components/ui/wait/UiWaiting'
import { LibraryRecipeLoaded } from '@/frontend/features/library/components/recipe/LibraryRecipeLoaded'
import { AppContext } from '@/frontend/hooks/app/useApp'
import { foodQueries } from '@/frontend/queries/foodQueries'
import { queryClient } from '@/frontend/queries/queryClient'
import { translator } from '@/shared/i18n/language/translator'
import { formatOf } from '../../../../../plugins/builders/formats'
import { listedFood } from '../../../../../plugins/builders/listedFoods'
import { userOf } from '../../../../../plugins/builders/users'
import { stubDom } from '../../../../../plugins/stubs/dom'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of a recipe', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says that there is no recipe when the address names an ordinary food', () => {
    const item = listedFood()
    queryClient.setQueryData(foodQueries.get(item.id).queryKey, { item })
    const page = draw(UiWaiting, { children: draw(LibraryRecipeLoaded, { id: item.id, use: 'view' }) })
    const app = { user: userOf(), t: translator('en'), fmt: formatOf() }
    const dom = stubDom()
    dom.draw(draw(QueryClientProvider, { client: queryClient }, draw(AppContext, { value: app }, page)))
    expect(dom.text()).toContain('That no longer exists')
  })
})
