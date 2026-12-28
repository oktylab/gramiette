import { describe, expect, it } from 'vitest'
import { goesBack, isBackSwipe, startsAtEdge, swipesBack, towardBack } from '@/page/gestures/backSwipe'

const WIDTH = 360

it.each([
  ['any page on Android', { ios: false, android: true }, false, true],
  ['the app on an iPhone', { ios: true, android: false }, true, true],
  ['a tab of Safari, which has its own', { ios: true, android: false }, false, false],
  ['a computer', { ios: false, android: false }, true, false],
])('%s swipes back: %#', (_what, phone, isApp, swipes) => {
  expect(swipesBack(phone, isApp)).toBe(swipes)
})

describe('a page that is read from the left, and one that is read from the right', () => {
  it('have their edge on that side', () => {
    const starts = (isRtl: boolean): boolean[] => [0, 15, 60, 345, WIDTH].map((x) => startsAtEdge(x, WIDTH, isRtl))
    expect(starts(false)).toEqual([true, true, false, false, false])
    expect(starts(true)).toEqual([false, false, false, true, true])
  })

  it('go back the way the finger comes from it', () => {
    expect([towardBack(4, 90, false), towardBack(350, 264, true)]).toEqual([86, 86])
    expect(towardBack(90, 4, false)).toBe(-86)
  })
})

it.each([
  ['nothing yet', 6, 7, null],
  ['a swipe', 14, 3, true],
  ['a slanted swipe', 25, 20, true],
  ['a scroll', 12, 40, false],
  ['exactly between the two', 20, -20, false],
  ['a swipe the other way', -45, 1, false],
])('%s: %i to the side and %i down', (_what, dx, dy, isSwipe) => {
  expect(isBackSwipe(dx, dy)).toBe(isSwipe)
})

it.each([
  ['held past a third', 121, 0, true],
  ['held before it', 119, 0, false],
  ['drawn slowly', 100, 350, false],
  ['a flick', 25, 700, true],
  ['a twitch', 9, 1500, false],
  ['far, but flicked back', 300, -700, false],
  ['past the edge', -12, 700, false],
])('%s, %i px at %i px a second, goes back: %s', (_what, dx, speed, isGone) => {
  expect(goesBack(dx, WIDTH, speed)).toBe(isGone)
})
