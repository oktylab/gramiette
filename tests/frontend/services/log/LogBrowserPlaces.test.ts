import { describe, expect, it, vi } from 'vitest'
import { stubKeyedStore } from '../../../plugins/stubs/keyedStore'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the logs in a browser', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are kept line by line, told to who follows them, and the oldest go when there is no more room', async () => {
    const kept = stubKeyedStore()
    const day = Date.parse('2026-12-01T10:00:00Z')
    vi.useFakeTimers({ now: day, toFake: ['Date'] })
    kept
      .set([day - 3, 1, 9], 'too old\n')
      .set([day - 2, 2, 49_999_990], 'large\n')
      .set([day - 1, 3, 5], 'last\n')
    const { logBrowserPlaces: places } = await import('@/frontend/services/log/LogBrowserPlaces')
    const heard: string[] = []
    const stop = places.follow((lines) => heard.push(lines))
    await expect.poll(() => heard, { message: 'first what was there' }).toEqual(['large\nlast\n'])
    await places.add('one\n')
    vi.setSystemTime(day + 11 * 60_000)
    await places.add('two\n')
    stop()
    await places.add('three\n')
    expect(heard).toEqual(['large\nlast\n', 'one\n', 'two\n'])
    expect(await places.pieces()).toEqual([
      { at: day - 600_000, bytes: 49_999_995 },
      { at: day, bytes: 4 },
      { at: day + 600_000, bytes: 10 },
    ])
    await places.remove({ from: day, to: day + 600_000 })
    expect(await places.pieces()).toEqual([
      { at: day - 600_000, bytes: 49_999_995 },
      { at: day + 600_000, bytes: 10 },
    ])
    const { content, ...file } = await places.make({ name: 'a.txt', head: '{}', from: day, to: day + 1_200_000 })
    expect(file).toEqual({ name: 'a.txt', mime: 'text/plain', bytes: 13 })
    expect(await content?.text()).toBe('{}\ntwo\nthree\n')
    await places.forget()
    expect(await places.pieces()).toEqual([])
  })
})
