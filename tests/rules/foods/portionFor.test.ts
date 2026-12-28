import { expect, it } from 'vitest'
import { portionFor } from '@/rules/foods/portionFor'
import { oliveOil, peanutButter } from '../../builders/basisFoods'

it.each([
  [{ amount: 35, unit: 'g' }],
  [{ amount: 0.5, unit: 'serving:jar' }],
  // a portion of one's own, which this page may not know yet
  [{ amount: 1, unit: 'serving:u-4c1' }],
])('takes %j of last time again', (last) => {
  expect(portionFor(peanutButter, last, false)).toEqual(last)
})

it.each([
  [null, 'it was never logged'],
  [undefined, 'nobody knows whether it was'],
  [{ amount: 2, unit: 'serving:slice' }, 'that serving is gone'],
  [{ amount: 100, unit: 'ml' }, 'it cannot be measured like that any more'],
  [{ amount: 0, unit: 'serving:u-4c1' }, 'it was nothing'],
])('starts anew after %j: %s', (last, _why) => {
  expect(portionFor(peanutButter, last, false)).toEqual({ amount: 1, unit: 'serving:spoon' })
})

it('starts in the units of the person', () => {
  expect(portionFor(oliveOil, null, true)).toEqual({ amount: 8, unit: 'fl_oz' })
})
