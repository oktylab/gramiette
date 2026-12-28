import { describe, expect, it } from 'vitest'
import { recentSearches } from '@/contracts/recentSearches'
import { openScope } from '@/entrypoints/api/database'
import { RecentSearchService } from '@/services/foods/RecentSearchService'
import { openApp } from '../../support/openApp'
import { owner } from '../../support/person'

async function search(...all: string[]): Promise<void> {
  const { user } = await owner()
  const searches = (await openScope()).use(RecentSearchService)
  for (const words of all) await searches.save(user.id, words)
}

describe('RecentSearchService', () => {
  const app = openApp()

  it('lists each search once, the last one first', async () => {
    await search('oats', 'milk', 'oats')
    expect(await app.ask(recentSearches.list, {})).toEqual({ items: ['oats', 'milk'] })
  })

  it('does not remember a single letter', async () => {
    await search('o', 'oa')
    expect(await app.ask(recentSearches.list, {})).toEqual({ items: ['oa'] })
  })

  it('keeps the last fifteen', async () => {
    const all = Array.from({ length: 17 }, (_, i) => `food ${i + 1}`)
    await search(...all)
    expect(await app.ask(recentSearches.list, {})).toEqual({ items: all.slice(2).reverse() })
  })
})
