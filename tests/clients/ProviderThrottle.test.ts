import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProviderThrottle } from '@/clients/ProviderThrottle'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const NEVER = new AbortController().signal
const throttle = (most: number): ProviderThrottle =>
  new ProviderThrottle({ name: 'X', requests: { most, withinMs: 60_000 } })

describe('ProviderThrottle', () => {
  it('lets the eleventh wait until the first is a minute old', async () => {
    const ten = throttle(10)
    for (let i = 0; i < 10; i++) await ten.turn(NEVER)
    const went = vi.fn()
    void ten.turn(NEVER).then(went)
    await vi.advanceTimersByTimeAsync(59_999)
    expect(went).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(went).toHaveBeenCalled()
  })

  it('gives the place of one that is given up while it waits to the next', async () => {
    const one = throttle(1)
    await one.turn(NEVER)
    const old = new AbortController()
    const waiting = one.turn(old.signal)
    old.abort()
    await expect(waiting).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(60_000)
    const went = vi.fn()
    void one.turn(NEVER).then(went)
    await vi.advanceTimersByTimeAsync(0)
    expect(went).toHaveBeenCalled()
  })

  it('refuses a pressed button instead of letting it wait', () => {
    const one = throttle(1)
    one.take()
    expect(() => one.take()).toThrow(/try again in a minute/)
  })
})
