import { vi } from 'vitest'
import type { UserSettings } from '@/shared/config/settings/app'
import type { Food } from '@/shared/schemas/foods/foods'
import { products } from '@/shared/schemas/foods/products'
import { profile } from '@/shared/schemas/profile/profile'
import { recordedHits } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { type Answer, type Asked, network } from '../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('izem', () => recordedHits('off-search.json'))
  .extend('server', () => (says: { typed?: Answer[]; pressed?: Answer[]; product?: Answer[] }): Asked[] => {
    return network({
      'https://search.': says.typed ?? { status: 404 },
      '/cgi/search.pl': says.pressed ?? { status: 404 },
      '/product/': says.product ?? { status: 404 },
    })
  })
  .extend('which', () => (asked: Asked[]): string[] => {
    return asked.map(({ url }) => {
      if (url.startsWith('https://search.')) return 'typed'
      return url.includes('/cgi/search.pl') ? 'pressed' : 'product'
    })
  })
  .extend('later', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    return (minutes: number) => void vi.advanceTimersByTime(minutes * 60_000)
  })
  .extend('choose', ({ app }) => async (settings: Partial<UserSettings>): Promise<void> => {
    await app.ask(profile.change, { body: { settings } })
  })
  .extend('search', ({ app }) => async (q: string, again = false): Promise<Food[]> => {
    return (await app.ask(products.search, { body: { q, again } })).items
  })
  .extend('refused', ({ app }) => (q: string, again = false): Promise<string> => {
    return app.refusal(products.search, { body: { q, again } })
  })
