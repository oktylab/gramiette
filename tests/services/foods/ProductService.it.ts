import { vi } from 'vitest'
import type { UserSettings } from '@/config/settings/app'
import { products } from '@/contracts/products'
import { profile } from '@/contracts/profile'
import { recordedHits } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { type Answer, type Asked, network } from '../../plugins/stubs/network'

/**
 * `izem`: what the search answered for three products on 2026-12-28; `server(says)`: the newer search, the old one and the
 * products, each answers in turn, the last answer again and again; `which(asked)`: which of the three was asked;
 * `later(minutes)`: so much time goes by; `choose(settings)`: the person changes them; `search(q, again)`: the foods the
 * app answers; `refused(q, again)`: the code it refuses with
 */
export const it = base
  .extend('izem', () => recordedHits('off-search.json'))
  .extend(
    'server',
    () =>
      (says: { typed?: Answer[]; pressed?: Answer[]; product?: Answer[] }): Asked[] =>
        network({
          'https://search.': says.typed ?? { status: 404 },
          '/cgi/search.pl': says.pressed ?? { status: 404 },
          '/product/': says.product ?? { status: 404 },
        }),
  )
  .extend(
    'which',
    () => (asked: Asked[]) =>
      asked.map(({ url }) => {
        if (url.startsWith('https://search.')) return 'typed'
        return url.includes('/cgi/search.pl') ? 'pressed' : 'product'
      }),
  )
  .extend('later', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    return (minutes: number) => void vi.advanceTimersByTime(minutes * 60_000)
  })
  .extend(
    'choose',
    ({ app }) =>
      (settings: Partial<UserSettings>) =>
        app.ask(profile.change, { body: { settings } }),
  )
  .extend('search', ({ app }) => async (q: string, again = false) => {
    const { items } = await app.ask(products.list, { body: { q, again } })
    return items
  })
  .extend(
    'refused',
    ({ app }) =>
      (q: string, again = false) =>
        app.refusal(products.list, { body: { q, again } }),
  )
