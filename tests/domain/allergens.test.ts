import { describe, expect, it } from 'vitest'
import { ALLERGENS, allergensFromTags, asWritten } from '@/domain/allergens'
import { translator } from '@/i18n'

// "en" names of their list of allergens (static.openfoodfacts.org/data/taxonomies/allergens.json), read on 2026-12-28
const THEIRS =
  'gluten crustaceans eggs fish peanuts soybeans milk nuts celery mustard sesame-seeds sulphur-dioxide-and-sulphites lupin molluscs'

describe('the allergens of a label', () => {
  it('are the 14 of the EU as Open Food Facts names them, each with a name in both languages', () => {
    expect(allergensFromTags(THEIRS.split(' ').map((id) => `en:${id}`))).toEqual([...ALLERGENS])
    for (const locale of ['en', 'fr']) {
      const names = ALLERGENS.map((id) => translator(locale)(`allergen.${id}`))
      expect(new Set(names.filter(Boolean)).size).toBe(14)
    }
  })

  it('are found when somebody typed them by hand, in the language of the product or another', () => {
    const typed = ['fr:lait', 'en:lait', 'de:Milch', 'fr:Œufs', 'de:Erdnüsse', 'fr:fruits-à-coque', 'es:trigo', 'soja']
    expect(allergensFromTags(typed)).toEqual(['milk', 'eggs', 'peanuts', 'nuts', 'gluten', 'soybeans'])
  })

  it('are never dropped for having no name here', () => {
    expect(allergensFromTags(['en:kiwi', 'fr:truc-rare', 'en:milk'])).toEqual(['en:kiwi', 'fr:truc-rare', 'milk'])
    expect(asWritten('fr:truc-rare')).toBe('truc rare')
  })

  it('are none for "none" and for what is no list', () => {
    expect(allergensFromTags(['en:none', '', 7])).toEqual([])
    expect(allergensFromTags('en:milk')).toEqual([])
  })
})
