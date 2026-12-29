import { describe, expect, it as base } from 'vitest'
import { stopIosFocusZoom } from '@/page/app/keyboard/focusZoom'
import type { Browser } from '@/page/app/look/textSize'

/**
 * `viewport`; `pageOn(userAgent, isApple)`: the page of one phone with the contents of its viewport `tags`, and `changed`,
 * what the browser calls after React touched them
 */
const it = base
  .extend('viewport', 'width=device-width, initial-scale=1')
  .extend('pageOn', ({ viewport }) => (userAgent: string, isApple: boolean) => {
    const tags = [viewport]
    const observers: (() => void)[] = []
    const tagAt = (_: string, at: number): object => ({
      getAttribute: () => tags[at],
      setAttribute: (_name: string, content: string) => tags.splice(at, 1, content),
    })
    const browser = {
      document: { head: {}, querySelectorAll: () => tags.map(tagAt) },
      CSS: { supports: () => isApple },
      navigator: { userAgent, maxTouchPoints: 5 },
      MutationObserver: class {
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        constructor(tell: () => void) {
          observers.push(tell)
        }

        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        observe(): void {
          // nothing to do: the test tells about the change itself
        }
      },
    }
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole Window
    return { browser: browser as unknown as Browser, tags, changed: () => observers.at(-1)?.() }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('stopIosFocusZoom, a small text field that gets the focus', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('no longer zooms the page in on iOS', ({ viewport, pageOn }) => {
    const { browser, tags } = pageOn('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', true)
    expect(stopIosFocusZoom(browser)).toBe(true)
    expect(tags).toEqual([`${viewport}, maximum-scale=1`])
    expect(stopIosFocusZoom(browser)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is left alone on Android, where the limit would forbid zooming by hand', ({ viewport, pageOn }) => {
    const { browser, tags } = pageOn('Mozilla/5.0 (Linux; Android 14; Pixel 7)', false)
    expect(stopIosFocusZoom(browser)).toBe(false)
    expect(tags).toEqual([viewport])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('holds for the tag React adds later', ({ viewport, pageOn }) => {
    const { browser, tags, changed } = pageOn('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', false)
    expect(stopIosFocusZoom(browser)).toBe(true)
    tags.push(viewport)
    changed()
    expect(tags).toEqual([`${viewport}, maximum-scale=1`, `${viewport}, maximum-scale=1`])
  })
})
