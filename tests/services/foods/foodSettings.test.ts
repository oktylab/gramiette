import { describe, expect, it } from 'vitest'
import { profile } from '@/contracts/profile'
import { openApp } from '../../support/openApp'

describe('the settings of the food search', () => {
  const app = openApp()

  it('refuse a made-up country', async () => {
    const { user } = await app.ask(profile.change, { body: { settings: { offCountry: 'IT' } } })
    expect(user.settings.offCountry).toBe('IT')
    for (const offCountry of ['QQ', 'switzerland'])
      expect(await app.refusal(profile.change, { body: { settings: { offCountry } } })).toBe('invalid_input')
  })
})
