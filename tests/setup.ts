// Before every test file: every language is there at once, as in the worker, and no address answers but
// those a test names with network() (tests/stubs/network.ts). One that was asked all the same fails the
// test, also when the app got over it.
import { afterEach } from 'vitest'
import { silence } from './stubs/network'

silence()

afterEach(() => {
  const urls = silence()
  if (urls.length)
    throw new Error(
      `this test asked ${urls.join(', ')}, and nobody answers there: say what it answers with network() of tests/stubs/network.ts`,
    )
})
