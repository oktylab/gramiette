import { describe, expect, vi } from 'vitest'
import { profile } from '@/shared/schemas/profile/profile'
import { it } from '../../plugins/it'
import { phoneWith } from '../../plugins/rawRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person has not chosen yet', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the first language of the phone the app speaks, and else English', async ({ app }) => {
    const phones: [string[], string][] = [
      [['de-CH', 'fr-CH', 'en'], 'fr'],
      [['en-US', 'fr'], 'en'],
      [['ja-JP'], 'en'],
    ]
    for (const [languages, locale] of phones) {
      vi.stubGlobal('navigator', { languages })
      await phoneWith(() => Promise.resolve())
      expect.soft((await app.ask(profile.get, {})).item.locale, languages.join()).toBe(locale)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no list of nutrients: only what was chosen is kept, without the energy', async ({ app }) => {
    const kept = async (overview: unknown): Promise<unknown> => {
      await app.ask(profile.change, { body: { settings: { overview } } })
      return (await app.ask(profile.get, {})).item.settings.overview
    }
    expect((await app.ask(profile.get, {})).item.settings.overview).toBeNull()
    expect(await kept({ tiles: ['fat'], more: ['energy', 'iron'] })).toEqual({ more: ['iron'] })
    expect(await kept({ more: [] }), 'an empty list is a choice').toEqual({ more: [] })
    expect(await kept(null)).toBeNull()
    const wrong = { settings: { overview: { more: 'iron' } } }
    expect(await app.refusal(profile.change, { body: wrong })).toBe('invalid_input')
  })
})
