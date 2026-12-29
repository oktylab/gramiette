import { expect, it } from 'vitest'
import { TODAY_FIXED, todayLayout } from '@/config/todayLayout'

it('Today begins with everything but what fits, and with the calories', () => {
  const { hidden, shown } = todayLayout(null)
  expect(hidden).toEqual(['fits'])
  expect(shown).toEqual(['week', 'overview', 'activities', 'meals', 'drinks', 'note'])
})

it('Today always has its overview and its meals, and can be without the calories', () => {
  const { hidden, shown } = todayLayout({ order: ['meals'], hidden: [...TODAY_FIXED, 'week', 'calories'] })
  expect(hidden).toEqual(['week', 'calories'])
  expect(shown).toEqual(expect.arrayContaining(['overview', 'meals']))
})

it('Today forgets the card for fasting, which an earlier version had', () => {
  const { order } = todayLayout({
    order: ['fasting', 'supplements', 'week', 'overview', 'meals', 'fits'],
    hidden: ['fasting'],
  })
  expect(order).toEqual(['week', 'overview', 'activities', 'meals', 'fits', 'drinks', 'note'])
})
