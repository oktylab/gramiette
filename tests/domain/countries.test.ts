import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { countriesByOffTag, countryCodes, offCountryTag } from '@/domain/countries'

describe('the tag of Open Food Facts', () => {
  it.each([
    ['FR', 'en:france'],
    ['NZ', 'en:new-zealand'],
    ['TT', 'en:trinidad-and-tobago'],
    ['CI', 'en:cote-d-ivoire'],
    ['KN', 'en:saint-kitts-and-nevis'],
    ['HK', 'en:hong-kong'],
    ['MM', 'en:myanmar'],
  ])('of %s is its English name: %s', (code, tag) => {
    expect(offCountryTag(code)).toBe(tag)
  })

  it.each([
    ['TR', 'en:turkey'],
    ['CD', 'en:democratic-republic-of-the-congo'],
    ['MO', 'en:macau'],
  ])('of %s is not the name Unicode has: %s', (code, tag) => {
    expect(offCountryTag(code)).toBe(tag)
  })

  it.each(['UN', 'ZZ', 'fr', 'FRA', ''])('"%s" has none', (code) => {
    expect(offCountryTag(code)).toBeNull()
  })
})

it.each([
  ['en:france', 'FR'],
  ['en:turkey', 'TR'],
  ['en:world', undefined],
  ['fr:france', undefined],
  ['', undefined],
])('the tag %j is the country %j', (tag, code) => {
  expect(countriesByOffTag().get(tag)).toBe(code)
})

it('has a flag for every country', () => {
  const flags = new Set(readdirSync('node_modules/country-flag-icons/3x2'))
  expect(countryCodes().filter((code) => !flags.has(`${code}.svg`))).toEqual([])
})

it('lists every country once, and nothing that is none', () => {
  const codes = countryCodes()
  expect(codes).toEqual(expect.arrayContaining(['DZ', 'FR', 'JP', 'ZW']))
  expect(new Set(codes).size).toBe(codes.length)
  // a union, a test code, and the old code of a country that is listed under its new one
  for (const code of ['EU', 'XA', 'DD']) expect(codes).not.toContain(code)
})
