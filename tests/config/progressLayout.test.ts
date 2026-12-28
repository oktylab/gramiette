import { expect, it } from 'vitest'
import { progressLayout } from '@/config/progressLayout'

it('Progress begins with the check-in, and any of its cards can go', () => {
  const { order, shown } = progressLayout(null)
  expect(shown).toEqual(order)
  expect(shown[0]).toBe('checkin')
  expect(progressLayout({ hidden: order }).shown).toEqual([])
})
