import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Press } from '@/page/gestures/Press'

const FRAME_MS = 16

// A link of the bar, as far as a press looks at it.
class Link {
  readonly dataset: Record<string, string> = {}
  readonly origin = 'https://localhost'
  readonly pathname = '/progress'

  matches(selector: string): boolean {
    return ['a[href]', '#bar a', '#tabbar > a'].some((own) => selector.includes(own))
  }

  closest(selector: string): Link | null {
    return this.matches(selector) ? this : null
  }
}

describe('a press', () => {
  const location = { origin: 'https://localhost', pathname: '/' }
  let handlers: Map<string, (event: object) => void>
  let link: Link

  function tap(): void {
    const event = {
      target: link,
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: 'touch',
      clientX: 0,
      clientY: 0,
    }
    for (const type of ['pointerdown', 'pointerup', 'click']) handlers.get(type)?.(event)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    handlers = new Map()
    link = new Link()
    location.pathname = '/'
    vi.stubGlobal('Element', Link)
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('location', location)
    vi.stubGlobal('requestAnimationFrame', (look: () => void) => setTimeout(look, FRAME_MS))
    vi.stubGlobal('document', {
      addEventListener: (type: string, handler: (event: object) => void) => handlers.set(type, handler),
    })
    new Press()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('stays lit on a link until the page is there, then fades', () => {
    tap()
    vi.advanceTimersByTime(300)
    expect(link.dataset.pressed).toBe('aim')
    location.pathname = '/progress'
    vi.advanceTimersByTime(FRAME_MS)
    expect(link.dataset.pressed).toBe('out')
    vi.advanceTimersByTime(200)
    expect(link.dataset.pressed).toBeUndefined()
  })

  it('gives up on a page that does not come', () => {
    tap()
    vi.advanceTimersByTime(600 + FRAME_MS)
    expect(link.dataset.pressed).toBe('out')
  })

  it('on what opens nothing it is seen for a moment only', () => {
    location.pathname = link.pathname
    tap()
    expect(link.dataset.pressed).toBe('aim')
    vi.advanceTimersByTime(100)
    expect(link.dataset.pressed).toBe('out')
  })
})
