import { describe, expect, it } from 'vitest'
import { detectPlatform } from '@/page/app/start/platform'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('detectPlatform', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['an Android phone', 'Mozilla/5.0 (Linux; Android 16; moto g) Chrome/140.0 Mobile', 10, 'android'],
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Mobile/15E148', 5, 'ios'],
    // it calls itself a Mac, which has no touch screen
    [
      'an iPad',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_2) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15',
      5,
      'ios',
    ],
    [
      'a Mac',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_2) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15',
      0,
      null,
    ],
    ['a computer', 'Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Firefox/145.0', 0, null],
  ])('knows %s', (_what, userAgent, maxTouchPoints, system) => {
    expect(detectPlatform({ userAgent, maxTouchPoints })).toEqual({
      ios: system === 'ios',
      android: system === 'android',
    })
  })
})
