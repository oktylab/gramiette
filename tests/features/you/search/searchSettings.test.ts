import { describe, expect, it } from 'vitest'
import { PAGE_IDS, pageOf, PAGES } from '@/features/you/addresses'
import { searchSettings } from '@/features/you/search/searchSettings'
import { SETTINGS_INDEX } from '@/features/you/search/settingsIndex'
import { translator } from '@/i18n'

const en = translator('en')
const fr = translator('fr')

describe('search in settings', () => {
  it('every entry has words to show in both languages, and its own address', () => {
    const keys = SETTINGS_INDEX.flatMap(({ key, page }) => (page ? [key, page] : [key]))
    for (const key of keys) for (const t of [en, fr]) expect(t(key), key).not.toBe(key)
    expect(new Set(SETTINGS_INDEX.map(({ href }) => href)).size).toBe(SETTINGS_INDEX.length)
  })

  it('every page can be found, and every address is a page', () => {
    const pages = new Set(SETTINGS_INDEX.map(({ href }) => href.replace(/#.*/, '')))
    for (const id of Object.keys(PAGES)) expect(pages, id).toContain(`/settings/${id}`)
    const found = [...pages].flatMap((href) => (href.startsWith('/settings/') ? [href.slice('/settings/'.length)] : []))
    expect(PAGE_IDS).toEqual(expect.arrayContaining(found))
  })

  it('finds a setting by its own words and opens its row', () => {
    expect(searchSettings('quiet', en)[0]).toMatchObject({ href: '/settings/notifications#quiet' })
    expect(searchSettings('accent', en)[0]?.href).toBe('/settings/general#accent')
  })

  it('finds a setting by what else people call it', () => {
    expect(searchSettings('dark mode', en)[0]?.href).toBe('/settings/general#theme')
    expect(searchSettings('kilojoules', fr)[0]?.href).toBe('/settings/general#energyUnit')
    expect(searchSettings('health connect', en)[0]?.href).toBe('/settings/data#health')
    expect(searchSettings('forbes', en)).toEqual([])
  })

  it('finds what is set on the screen it changes', () => {
    expect(searchSettings('show calories', en)[0]?.href).toBe('/?edit=calories')
    expect(searchSettings('clavier', fr)[0]?.href).toBe('/add?menu=keyboard')
    expect(searchSettings('disposition', fr).map(({ href }) => href)).toEqual(
      expect.arrayContaining(['/?edit=cards', '/progress?edit=1']),
    )
  })

  it('works in the language of the person and ignores case and accents', () => {
    expect(searchSettings('LANGUE', fr)[0]?.href).toBe('/settings/general#language')
    expect(searchSettings('theme', fr)[0]?.href).toBe('/settings/general#theme')
    expect(searchSettings('zzzz', en)).toEqual([])
    expect(searchSettings('  ', en)).toEqual([])
  })

  it('old addresses still open a page', () => {
    expect(pageOf('person')).toBe('body')
    expect(pageOf('rings')).toBe('general')
    expect(pageOf('connections')).toBe('data')
    expect(pageOf('training')).toBe('targets')
    expect(pageOf('drinks')).toBe('targets')
  })
})
