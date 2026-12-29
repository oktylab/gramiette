import { expect, it } from 'vitest'
import { tabOf } from '@/page/gestures/tabs'

it('lights the tab a page is opened from', () => {
  expect(tabOf('/')).toBe('/')
  expect(tabOf('/settings/plan')).toBe('/you')
  expect(tabOf('/nutrients/iron')).toBe('/progress')
  expect(tabOf('/recipes/12')).toBe('/you')
  expect(tabOf('/library')).toBe('/you')
  expect(tabOf('/activity')).toBe('/activity')
  expect(tabOf('/somewhere')).toBeNull()
})
