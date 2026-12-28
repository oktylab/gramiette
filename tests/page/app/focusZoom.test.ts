import { describe, expect, it } from 'vitest'
import { stopIosFocusZoom } from '@/page/app/focusZoom'
import type { Browser } from '@/page/app/textSize'

const VIEWPORT = 'width=device-width, initial-scale=1'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7)'

class Tag {
  content: string

  constructor(content: string) {
    this.content = content
  }
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  getAttribute(): string {
    return this.content
  }
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  setAttribute(_: string, content: string): void {
    this.content = content
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The page of one phone with its viewport tags. `changed` is what the browser calls after React touched them.
function pageOn(userAgent: string, isApple: boolean): { browser: Browser; tags: Tag[]; changed: () => void } {
  const tags = [new Tag(VIEWPORT)]
  let changed = (): void => undefined
  class Observer {
    constructor(tell: () => void) {
      changed = tell
    }
    //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    observe(): void {
      // nothing to do: the test tells about the change itself
    }
  }
  const browser = {
    document: { head: {}, querySelectorAll: () => tags },
    CSS: { supports: () => isApple },
    navigator: { userAgent, maxTouchPoints: 5 },
    MutationObserver: Observer,
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole Window
  return { browser: browser as unknown as Browser, tags, changed: () => changed() }
}

describe('a small text field that gets the focus', () => {
  it('no longer zooms the page in on iOS', () => {
    const { browser, tags } = pageOn(IPHONE, true)
    expect(stopIosFocusZoom(browser)).toBe(true)
    expect(tags.map(({ content }) => content)).toEqual([`${VIEWPORT}, maximum-scale=1`])
    expect(stopIosFocusZoom(browser)).toBe(false)
  })

  it('is left alone on Android, where the limit would forbid zooming by hand', () => {
    const { browser, tags } = pageOn(ANDROID, false)
    expect(stopIosFocusZoom(browser)).toBe(false)
    expect(tags.map(({ content }) => content)).toEqual([VIEWPORT])
  })

  it('holds for the tag React adds later', () => {
    const { browser, tags, changed } = pageOn(IPHONE, false)
    expect(stopIosFocusZoom(browser)).toBe(true)
    tags.push(new Tag(VIEWPORT))
    changed()
    expect(tags.map(({ content }) => content)).toEqual([`${VIEWPORT}, maximum-scale=1`, `${VIEWPORT}, maximum-scale=1`])
  })
})
