import { describe, expect, it } from 'vitest'
import { translator } from '@/shared/i18n/language/translator'
import { formatUnitWord } from '@/frontend/utils/format/formatUnitWord'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('unitWord', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['1 cup', '1 tasse'],
    ['2 Tablespoons', '2 c. à s.'],
    ['1 extra large egg', '1 très gros œuf'],
    ['1 cup, sliced', '1 tasse, en tranches'],
    ['0.5 reference serving', '0.5 portion de référence'],
    ['1 Barscoop', '1 Barscoop'],
    ['3 wedges', '3 wedges'],
  ])('the portion "%s" is "%s" in French', (english, french) => {
    expect(formatUnitWord(english, translator('fr'))).toBe(french)
    expect(formatUnitWord(english, translator('en'))).toBe(english)
  })
})
