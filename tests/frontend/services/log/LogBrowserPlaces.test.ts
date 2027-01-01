import { gunzipSync } from 'node:zlib'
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
      { at: day - 600_000, bytes: 49_999_995, written: 49_999_995, packed: 0 },
      { at: day, bytes: 4, written: 4, packed: 0 },
      { at: day + 600_000, bytes: 10, written: 10, packed: 0 },
    ])
    await places.remove({ from: day, to: day + 600_000 })
    expect(await places.pieces()).toEqual([
      { at: day - 600_000, bytes: 49_999_995, written: 49_999_995, packed: 0 },
      { at: day + 600_000, bytes: 10, written: 10, packed: 0 },
    ])
    const { content, ...file } = await places.make({ name: 'a.jsonl.gz', head: '{}', from: day, to: day + 1_200_000 })
    expect(file).toMatchObject({ name: 'a.jsonl.gz', mime: 'application/gzip' })
    expect(gunzipSync((await content?.arrayBuffer()) ?? '').toString()).toBe('{}\ntwo\nthree\n')
    await places.forget()
    expect(await places.pieces()).toEqual([])
  })
})
