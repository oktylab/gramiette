import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast, toasts } from '@/page/app/toasts'

describe('toasts', () => {
  const shown = (): string | undefined => toasts.now()?.text
  const action = { label: 'Undo', run: (): void => undefined }

  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    toasts.remove()
    vi.useRealTimers()
  })

  it('goes after 3 seconds', () => {
    toast('Copied')
    vi.advanceTimersByTime(2999)
    expect(shown()).toBe('Copied')
    vi.advanceTimersByTime(1)
    expect(shown()).toBeUndefined()
  })

  it('stays 6 seconds when it offers something', () => {
    toast('Deleted', { action })
    vi.advanceTimersByTime(5999)
    expect(shown()).toBe('Deleted')
    vi.advanceTimersByTime(1)
    expect(shown()).toBeUndefined()
  })

  it('makes way for the next one, which has its own time', () => {
    toast('Deleted', { about: 'Oats', action })
    vi.advanceTimersByTime(5000)
    toast('Deleted', { about: 'Milk', action })
    vi.advanceTimersByTime(5999)
    expect(toasts.now()?.about).toBe('Milk')
    vi.advanceTimersByTime(1)
    expect(shown()).toBeUndefined()
  })

  it('stays while a finger rests on it, then has its whole time again', () => {
    toast('Deleted', { action })
    vi.advanceTimersByTime(5000)
    toasts.hold()
    vi.advanceTimersByTime(60_000)
    expect(shown()).toBe('Deleted')
    toasts.resume()
    vi.advanceTimersByTime(5999)
    expect(shown()).toBe('Deleted')
    vi.advanceTimersByTime(1)
    expect(shown()).toBeUndefined()
  })

  it('does not come back when the finger leaves after the button removed it', () => {
    toast('Deleted', { action })
    toasts.remove()
    toasts.resume()
    expect(shown()).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('goes when the person moves on, but not with the sheet that closes as it is done', () => {
    toast('Deleted', { action })
    vi.advanceTimersByTime(300)
    toasts.leaveBehind()
    expect(shown()).toBe('Deleted')
    vi.advanceTimersByTime(1000)
    toasts.leaveBehind()
    expect(shown()).toBeUndefined()
  })

  it('tells who listens about each change, until they stop listening', () => {
    const seen: (string | undefined)[] = []
    const stop = toasts.subscribe(() => seen.push(shown()))
    toast('Copied')
    vi.advanceTimersByTime(3000)
    stop()
    toast('Copied again')
    expect(seen).toEqual(['Copied', undefined])
  })
})
