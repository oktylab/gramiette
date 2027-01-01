import { describe, expect, it } from 'vitest'
import { allergensFromTags, asWritten } from '@/shared/calculations/foods/allergens'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the allergens of a label', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the 14 of the EU, also typed by hand in any language, and none is dropped for having no name here', () => {
    const theirs =
      'gluten crustaceans eggs fish peanuts soybeans milk nuts celery mustard sesame-seeds sulphur-dioxide-and-sulphites lupin molluscs'.split(
        ' ',
      )
    expect(allergensFromTags(theirs.map((id) => `en:${id}`))).toEqual(theirs)
    const typed = ['fr:lait', 'en:lait', 'de:Milch', 'fr:Œufs', 'de:Erdnüsse', 'fr:fruits-à-coque', 'es:trigo', 'soja']
    expect(allergensFromTags(typed)).toEqual(['milk', 'eggs', 'peanuts', 'nuts', 'gluten', 'soybeans'])
    expect(allergensFromTags(['en:kiwi', 'fr:truc-rare', 'en:milk'])).toEqual(['en:kiwi', 'fr:truc-rare', 'milk'])
    expect(asWritten('fr:truc-rare')).toBe('truc rare')
    expect(allergensFromTags(['en:none', '', 7])).toEqual([])
    expect(allergensFromTags('en:milk'), 'what is no list').toEqual([])
  })
})
