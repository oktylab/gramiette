import { describe, expect, vi } from 'vitest'
import { mapAreaSizes } from '@/frontend/services/map/offline/mapAreaSizes'
import { mapInTime } from '@/frontend/services/map/offline/mapInTime'
import { it as base } from '../../../../plugins/it'
import { mapAt } from '../../../../plugins/builders/mapPlaces'
import { stubLocalStorage } from '../../../../plugins/stubs/localStorage'
import { network } from '../../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('sizes', () => {
  stubLocalStorage()
  vi.useFakeTimers()
  const asked: string[] = []
  const server = { asked, isSlow: false }
  network({
    '/planet': { body: { tiles: ['https://tiles/ways/{z}/{x}/{y}'] } },
    '': async ({ url }, init) => {
      server.asked.push(url)
      if (server.isSlow) await new Promise((resolve) => setTimeout(resolve, 1000))
      init?.signal?.throwIfAborted()
      return new Response(null, { headers: { 'content-length': '10000' } })
    },
  })
  return server
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what is asked about a place', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the answer when it comes, and nothing without a network', async () => {
    expect(await mapInTime(() => Promise.resolve('Lisboa'))).toBe('Lisboa')
    expect(await mapInTime(() => Promise.reject(new Error('offline')))).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends after five seconds, for whoever waits and for the network', async ({ sizes }) => {
    sizes.isSlow = true
    const answer = mapInTime((signal) => mapAreaSizes(mapAt(64.15, -21.94), signal))
    await vi.advanceTimersByTimeAsync(5000)
    expect(await answer).toBeNull()
    const asked = sizes.asked.length
    expect(asked, 'four at once, each a second').toBeLessThanOrEqual(24)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(sizes.asked.length, 'nothing is asked for a size nobody waits for').toBe(asked)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks only for the part of a place that a tap beside it has not shown', async ({ sizes }) => {
    const { signal } = new AbortController()
    await mapAreaSizes(mapAt(-0.18, -78.47), signal)
    const { length } = sizes.asked
    expect(length, 'three for each of nine squares').toBe(27)
    const beside = await mapAreaSizes(mapAt(-0.18, -78.38), signal)
    expect(beside.hills, 'and it has a size').toBeGreaterThan(0)
    expect(sizes.asked.length - length, 'one column of three squares is new').toBe(9)
  })
})
