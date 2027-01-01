import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { countriesByOffTag, countryCodes, offCountryTag } from '@/shared/utils/countries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a country', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the name Open Food Facts gives it, there and back', () => {
    const tags = {
      FR: 'en:france',
      NZ: 'en:new-zealand',
      TT: 'en:trinidad-and-tobago',
      CI: 'en:cote-d-ivoire',
      KN: 'en:saint-kitts-and-nevis',
      HK: 'en:hong-kong',
      MM: 'en:myanmar',
      TR: 'en:turkey',
      CD: 'en:democratic-republic-of-the-congo',
      MO: 'en:macau',
    }
    for (const [code, tag] of Object.entries(tags)) {
      expect.soft(offCountryTag(code), code).toBe(tag)
      expect.soft(countriesByOffTag().get(tag), tag).toBe(code)
    }
    for (const code of ['UN', 'ZZ', 'fr', 'FRA', '']) expect.soft(offCountryTag(code), `"${code}"`).toBeNull()
    for (const tag of ['en:world', 'fr:france', ''])
      expect.soft(countriesByOffTag().get(tag), `"${tag}"`).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be chosen once, with its flag, and nothing can that is none', () => {
    const codes = countryCodes()
    expect(codes).toEqual(expect.arrayContaining(['DZ', 'FR', 'JP', 'ZW']))
    expect(new Set(codes).size).toBe(codes.length)
    for (const code of ['EU', 'XA', 'DD']) expect.soft(codes, code).not.toContain(code)
    const flags = new Set(readdirSync('node_modules/country-flag-icons/3x2'))
    expect(codes.filter((code) => !flags.has(`${code}.svg`))).toEqual([])
  })
})
