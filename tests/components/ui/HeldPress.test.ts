import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HeldPress } from '@/components/ui/HeldPress'

const PACE = { firstMs: 400, nextMs: 90, hurriesFrom: 3 }

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function held(): { press: HeldPress; counts: number[] } {
  const press = new HeldPress(PACE)
  const counts: number[] = []
  press.start((count) => counts.push(count))
  return { press, counts }
}

describe('a press that is held', () => {
  it('takes no step before its time, so a tap stays a tap', () => {
    const { press, counts } = held()
    vi.advanceTimersByTime(399)
    press.stop()
    vi.advanceTimersByTime(5000)
    expect(counts).toEqual([])
    expect(press.takeHeld()).toBe(false)
  })

  it('counts on, and hurries from the step it was told', () => {
    const { counts } = held()
    vi.advanceTimersByTime(400)
    expect(counts).toEqual([1])
    vi.advanceTimersByTime(180)
    expect(counts).toEqual([1, 2, 3])
    vi.advanceTimersByTime(80)
    expect(counts).toEqual([1, 2, 3, 4, 5])
  })

  it('says once that it was held, for the click that ends it', () => {
    const { press } = held()
    vi.advanceTimersByTime(400)
    press.stop()
    expect(press.takeHeld()).toBe(true)
    expect(press.takeHeld()).toBe(false)
  })

  it('begins anew with the next press', () => {
    const { press } = held()
    vi.advanceTimersByTime(400)
    const counts: number[] = []
    press.start((count) => counts.push(count))
    expect(press.takeHeld()).toBe(false)
    vi.advanceTimersByTime(400)
    expect(counts).toEqual([1])
  })
})
