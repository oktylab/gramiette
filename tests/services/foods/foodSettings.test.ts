import { describe, expect, it } from 'vitest'
import { profile } from '@/contracts/profile'
import { openApp } from '../../support/openApp'

describe('the settings for adding food', () => {
  const app = openApp()

  it('keep what is known and refuse the rest', async () => {
    const add = { order: 'often', keyboard: true } as const
    expect((await app.ask(profile.change, { body: { settings: { add } } })).user.settings.add).toEqual(add)
    for (const bad of [{ order: 'random' }, { keyboard: 'yes' }, { speed: 1 }])
      expect(await app.refusal(profile.change, { body: { settings: { add: bad } } })).toBe('invalid_input')
  })

  it('refuse a made-up country', async () => {
    const { user } = await app.ask(profile.change, { body: { settings: { offCountry: 'IT' } } })
    expect(user.settings.offCountry).toBe('IT')
    for (const offCountry of ['QQ', 'switzerland'])
      expect(await app.refusal(profile.change, { body: { settings: { offCountry } } })).toBe('invalid_input')
  })
})
