import { QueryClientProvider } from '@tanstack/react-query'
import { act, createElement as draw, type FunctionComponent } from 'react'
import { describe, expect, it as base } from 'vitest'
import { type FoodFavourites, useFoodFavourites } from '@/frontend/hooks/foods/item/useFoodFavourites'
import { queryClient } from '@/frontend/queries/queryClient'
import { stubDom } from '../../../../plugins/stubs/dom'
import { type EngineQuestion, settled, stubEngine } from '../../../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Stars {
  asked: EngineQuestion[]
  shown: () => string
  tap: (id: string) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('stars', async ({ task: _task }): Promise<Stars> => {
  const dom = stubDom()
  const asked = stubEngine()
  const now: FoodFavourites[] = []
  const Shown: FunctionComponent = () => {
    const favourites = useFoodFavourites()
    now[0] = favourites
    return [...favourites.ids].join(' ')
  }
  dom.draw(draw(QueryClientProvider, { client: queryClient }, draw(Shown)))
  await act(async () => asked[0]?.answer({ items: [{ id: 'soup' }] }))
  return {
    asked,
    shown: dom.text,
    tap: (id) =>
      act(async () => {
        now[0]?.toggle(id)
        await settled()
      }),
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the stars of foods', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows every tap at once, and saves one after the other', async ({ stars: { asked, shown, tap } }) => {
    expect(shown()).toBe('soup')
    await tap('rice')
    await tap('soup')
    await tap('soup')
    expect(shown()).toBe('rice soup')
    expect(asked.map(({ name }) => name)).toEqual(['GET favourites', 'PUT favourites/rice'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a refused star back, and none before it is asked again', async ({ stars: { asked, shown, tap } }) => {
    await tap('rice')
    await act(async () => asked[1]?.refuse('internal'))
    expect(shown()).toBe('rice soup'.split(' ').toReversed().join(' '))
    await act(async () => asked[2]?.answer({ items: [{ id: 'soup' }] }))
    expect(shown()).toBe('soup')
  })
})
