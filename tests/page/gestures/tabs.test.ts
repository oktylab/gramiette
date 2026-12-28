import { expect, it } from 'vitest'
import { tabOf } from '@/page/gestures/tabs'

it('lights the tab a page is opened from', () => {
  expect(tabOf('/')).toBe('/')
  expect(tabOf('/settings/targets')).toBe('/you')
  expect(tabOf('/nutrients/iron')).toBe('/progress')
  expect(tabOf('/supplements/new')).toBe('/library')
  expect(tabOf('/recipes/12')).toBe('/library')
  expect(tabOf('/somewhere')).toBeNull()
})
