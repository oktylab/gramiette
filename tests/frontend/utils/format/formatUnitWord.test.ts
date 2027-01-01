import { describe, expect, it } from 'vitest'
import { translator } from '@/shared/i18n/language/translator'
import { formatUnitWord } from '@/frontend/utils/format/formatUnitWord'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the portion of a food table', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is said in French where its words are known, and stays as it is in English', () => {
    const portions = {
      '1 cup': '1 tasse',
      '2 Tablespoons': '2 c. à s.',
      '1 extra large egg': '1 très gros œuf',
      '1 cup, sliced': '1 tasse, en tranches',
      '0.5 reference serving': '0.5 portion de référence',
      '3 wedges': '3 wedges',
    }
    for (const [english, french] of Object.entries(portions)) {
      expect.soft(formatUnitWord(english, translator('fr')), english).toBe(french)
      expect.soft(formatUnitWord(english, translator('en')), english).toBe(english)
    }
  })
})
