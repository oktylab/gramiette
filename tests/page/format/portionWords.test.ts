import { expect, it } from 'vitest'
import { translator } from '@/i18n'
import { unitWord } from '@/page/format/portionWords'

it.each([
  ['1 cup', '1 tasse'],
  ['2 Tablespoons', '2 c. à s.'],
  ['1 extra large egg', '1 très gros œuf'],
  ['1 cup, sliced', '1 tasse, en tranches'],
  ['0.5 reference serving', '0.5 portion de référence'],
  // no word of its own: the name of a brand stays
  ['1 Barscoop', '1 Barscoop'],
  ['3 wedges', '3 wedges'],
])('the portion "%s" is "%s" in French', (english, french) => {
  expect(unitWord(english, translator('fr'))).toBe(french)
  expect(unitWord(english, translator('en'))).toBe(english)
})
