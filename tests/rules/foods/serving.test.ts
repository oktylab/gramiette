import { describe, expect, it } from 'vitest'
import { amountIn } from '@/rules/foods/serving'

describe('the weight in a serving written as text', () => {
  // servings of real products read on 2026-12-28, and the last one as French bottles write it
  it.each([
    ['15g', 15, 'g'],
    ['1 serving (37 g)', 37, 'g'],
    ['2 tbsp. (37 g)', 37, 'g'],
    ['15 gram', 15, 'g'],
    ['1 colher de sopa (20 g)', 20, 'g'],
    ['115 grams (0.5 cup)', 115, 'g'],
    ['15.0 g (15 g | g)', 15, 'g'],
    ['250 ml', 250, 'ml'],
    ['1 verre (12,5 cl)', 125, 'ml'],
  ] as const)('%s', (text, quantity, unit) => {
    expect(amountIn(text)).toEqual({ quantity, unit })
  })

  it.each(['1 bowl', 'serving', '33', '2 gélules', '1 large', '1/2 l', '1 portion', '', null, undefined])(
    '%s names none',
    (text) => expect(amountIn(text)).toBeNull(),
  )
})
