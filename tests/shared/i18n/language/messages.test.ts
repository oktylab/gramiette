import { describe, expect, it as base } from 'vitest'
import { messages } from '@/shared/i18n/language/messages'
import { translator } from '@/shared/i18n/language/translator'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('texts', () =>
    Object.entries(messages).map(([key, [en, fr]]) => ({ key, en, fr, said: `${key}: ${en} | ${fr}` })),
  )
  .extend('labels', ({ texts }) => texts.filter(({ key }) => !/^(wiki|data)\./.test(key)))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the words of the app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are there in both languages, with the same places for a value, and no long dash', ({ texts }) => {
    const places = (text: string): string => [...text.matchAll(/\{\w+\}/g)].flat().sort().join()
    const wrong = texts.filter(({ en, fr }) => !en.trim() || !fr.trim() || places(en) !== places(fr))
    expect(wrong.map(({ said }) => said)).toEqual([])
    expect(texts.filter(({ en, fr }) => (en + fr).includes('\u2014')).map(({ said }) => said)).toEqual([])
    for (const locale of ['en', 'fr'])
      expect.soft(translator(locale)('weekday.short').split(','), locale).toHaveLength(7)
    const allergens = texts.filter(({ key }) => key.startsWith('allergen.'))
    for (const by of ['en', 'fr'] as const)
      expect.soft(new Set(allergens.map((text) => text[by])).size, `names in ${by}`).toBe(allergens.length)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are labels and not paragraphs, without dashes, middle dots or shouting, and say "tu"', ({ labels }) => {
    const longer = [
      { keys: /\.(info|ask)(\.|$)/, limit: { en: 220, fr: 270 } },
      { keys: /\.(why|error)(\.|$)/, limit: { en: 60, fr: 75 } },
      { keys: /\.(aria|out)(\.|$)/, limit: { en: 200, fr: 240 } },
    ]
    const long = labels.filter(({ key, en, fr }) => {
      const limit = longer.find(({ keys }) => keys.test(key))?.limit ?? { en: 48, fr: 60 }
      return en.length > limit.en || fr.length > limit.fr
    })
    const shorter = 'Say it shorter, or move it behind Info (a key ending in .info)'
    expect(
      long.map(({ said }) => said),
      shorter,
    ).toEqual([])
    const signs = labels.filter(({ en, fr }) => /[\u2013\u2014\u00b7!]/.test(en + fr))
    expect(signs.map(({ said }) => said)).toEqual([])
    const formal = labels.filter(({ fr }) => /\b(vous|votre|vos)\b/i.test(fr))
    expect(formal.map(({ said }) => said)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('carry a value as it was typed, and are English in a language the app does not speak', () => {
    expect(translator('fr')('add.logged', { name: 'Avoine' })).toContain('Avoine')
    expect(translator('en')('add.logged', { name: 'Mac $& Cheese' })).toBe('Logged Mac $& Cheese')
    expect(translator('xx')('common.save')).toBe('Save')
  })
})
