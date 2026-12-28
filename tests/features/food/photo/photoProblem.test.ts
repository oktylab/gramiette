import { expect, it } from 'vitest'
import { photoProblem } from '@/features/food/photo/photoProblem'

// The first three are the ones of ScanActivity.java.
it.each([
  ['camera permission denied', 'food.camera.denied'],
  ['camera not available', 'food.camera.unavailable'],
  ['photo not taken', 'food.photo.unreadable'],
  ['not a picture', 'food.photo.unreadable'],
  ['too large', 'food.photo.unreadable'],
])('%s', (message, text) => {
  expect(photoProblem(new Error(message))).toBe(text)
})
