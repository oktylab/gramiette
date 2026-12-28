import { expect, it } from 'vitest'
import { isMeasure, isPiece } from '@/rules/foods/portionLabel'

it.each(['1 egg', '1 medium apple', '1 slice, thin', ' 1 Fig ', '1 wing'])('"%s" is one of something', (label) => {
  expect(isPiece(label)).toBe(true)
})

it.each(['1 tbsp, chopped', '1 fl oz', '1 can (12 fl oz)', '1 NLEA serving', '1 Pint', '3 eggs', '10 grapes', '1'])(
  '"%s" is a measure, or more than one',
  (label) => {
    expect(isPiece(label)).toBe(false)
  },
)

it('tells an amount alone from a name', () => {
  expect(['40 g', '33cl', '1,5 L', '125.0 g.', '30'].every(isMeasure)).toBe(true)
  expect(['1 pot', '40 g (1 pot)', 'g', ''].some(isMeasure)).toBe(false)
})
