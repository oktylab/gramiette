// Before every test file. A worker runs many files, one after the other, so nothing a test replaced may be left for
// the next one: spies and globals go before each test by the config and after the last one here, the clock and the
// network after each. The clock starts at noon of TODAY each time. No address answers but those a test names with
// network(), and one that was asked all the same fails the test, also when the app got over it.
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
