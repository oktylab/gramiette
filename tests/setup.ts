import { afterAll, afterEach, vi } from 'vitest'
import { startClock } from './plugins/clock'
import { silence } from './plugins/stubs/network'

startClock()

silence()

afterAll(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

afterEach(() => {
  vi.useRealTimers()
  startClock()
  const urls = silence()
  if (urls.length)
    throw new Error(
      `this test asked ${urls.join(', ')}, and nobody answers there: say what it answers with network() of tests/plugins/stubs/network.ts`,
    )
})
