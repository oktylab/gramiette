import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { Press } from '@/page/gestures/Press'

/**
 * `location`: the page that is open; `link`: one of the bar to /progress, as far as a press looks at it; `frameMs`: how
 * often the page is looked at; `tap()`: a finger on the link, on a page that listens for presses
 */
const it = base
  .extend('location', () => ({ origin: 'https://localhost', pathname: '/' }))
  .extend('frameMs', 16)
  .extend('link', () => {
    class Link {
      readonly dataset: Record<string, string> = {}
      readonly origin = 'https://localhost'
      readonly pathname = '/progress'

      //////////////////////////////////////////////////////////////////////////////////////////////////////////////////
      //////////////////////////////////////////////////////////////////////////////////////////////////////////////////
      matches(selector: string): boolean {
        return ['a[href]', '#bar a', '#bar > .tab'].some((own) => selector.includes(own))
      }

      //////////////////////////////////////////////////////////////////////////////////////////////////////////////////
      //////////////////////////////////////////////////////////////////////////////////////////////////////////////////
      closest(selector: string): Link | null {
        return this.matches(selector) ? this : null
      }
    }
    vi.stubGlobal('Element', Link)
    return new Link()
  })
  .extend('tap', ({ location, link, frameMs }) => {
    const handlers = new Map<string, (event: object) => void>()
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('location', location)
    vi.stubGlobal('requestAnimationFrame', (look: () => void) => setTimeout(look, frameMs))
    vi.stubGlobal('document', {
      addEventListener: (type: string, handler: (event: object) => void) => handlers.set(type, handler),
    })
    new Press()
    const finger = { isPrimary: true, button: 0, pointerId: 1, pointerType: 'touch', clientX: 0, clientY: 0 }
    return (): void => {
      for (const type of ['pointerdown', 'pointerup', 'click']) handlers.get(type)?.({ target: link, ...finger })
    }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Press', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  beforeEach(() => void vi.useFakeTimers())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays lit on a link until the page is there, then fades', ({ location, link, frameMs, tap }) => {
    tap()
    vi.advanceTimersByTime(300)
    expect(link.dataset.pressed).toBe('aim')
    location.pathname = '/progress'
    vi.advanceTimersByTime(frameMs)
    expect(link.dataset.pressed).toBe('out')
    vi.advanceTimersByTime(200)
    expect(link.dataset.pressed).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives up on a page that does not come', ({ link, frameMs, tap }) => {
    tap()
    vi.advanceTimersByTime(600 + frameMs)
    expect(link.dataset.pressed).toBe('out')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('on what opens nothing it is seen for a moment only', ({ location, link, tap }) => {
    location.pathname = link.pathname
    tap()
    expect(link.dataset.pressed).toBe('aim')
    vi.advanceTimersByTime(100)
    expect(link.dataset.pressed).toBe('out')
  })
})
