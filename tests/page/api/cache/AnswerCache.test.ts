import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { AnswerCache } from '@/page/api/cache/AnswerCache'
import { ApiError } from '@/page/api/ApiError'

interface Waiting {
  resolve: (data: unknown) => void
  reject: (error: unknown) => void
}

/** `cache`; `asked`: the paths it asked, `waiting`: its questions in that order; `answer(which, data)` answers one */
const it = base
  .extend('asked', (): string[] => [])
  .extend('waiting', (): Waiting[] => [])
  .extend(
    'cache',
    ({ asked, waiting }) =>
      new AnswerCache((path) => {
        asked.push(path)
        return new Promise((resolve, reject) => waiting.push({ resolve, reject }))
      }),
  )
  .extend('answer', ({ waiting }) => async (which: number, data: unknown): Promise<void> => {
    waiting[which]?.resolve(data)
    await vi.advanceTimersByTimeAsync(0)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('AnswerCache', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  beforeEach(() => void vi.useFakeTimers())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks once for two cards that want the same, and keeps the answer fresh for 3 seconds', async ({
    cache,
    asked,
    answer,
  }) => {
    cache.show('/a')
    cache.show('/a')
    expect(asked).toEqual(['/a'])
    await answer(0, 1)
    expect(cache.get('/a')).toEqual({ data: 1, error: null })

    vi.advanceTimersByTime(2999)
    void cache.load('/a')
    expect(asked).toEqual(['/a'])
    vi.advanceTimersByTime(1)
    void cache.load('/a')
    expect(asked).toEqual(['/a', '/a'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the newest answer when an older one comes later', async ({ cache, answer }) => {
    cache.show('/a')
    void cache.reload('/a')
    await answer(1, 'after the change')
    await answer(0, 'before the change')
    expect(cache.get('/a').data).toBe('after the change')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what is on screen when the next answer is an error', async ({ cache, waiting, answer }) => {
    cache.show('/a')
    await answer(0, 1)
    void cache.reload('/a')
    waiting[1]?.reject(new ApiError(500, 'internal', 'broken'))
    await vi.advanceTimersByTimeAsync(0)
    expect(cache.get('/a').data).toBe(1)
    expect(cache.get('/a').error?.code).toBe('internal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says when nothing is on its way any more, a question asked again included', async ({ cache, answer }) => {
    const arrived: unknown[] = []
    cache.show('/a')
    void cache.arrived().then(() => arrived.push(cache.get('/a').data))
    void cache.reload('/a')
    await answer(0, 1)
    expect(arrived).toEqual([])
    await answer(1, 2)
    expect(arrived).toEqual([2])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no answer for a path nobody asked, always the same object', ({ cache }) => {
    expect(cache.get('/a')).toEqual({ error: null })
    expect(cache.get('/a')).toBe(cache.get(null))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks at once for what is on screen, then for the 12 pages left last, the newest first', async ({
    cache,
    asked,
    answer,
  }) => {
    cache.show('/shown')
    await answer(0, 1)
    for (let page = 1; page <= 13; page++) {
      const leave = cache.show(`/page/${page}`)
      await answer(page, page)
      vi.advanceTimersByTime(10)
      leave()
    }
    asked.length = 0

    cache.outdate((path) => path !== '/page/7')
    expect(asked).toEqual(['/shown'])
    await vi.advanceTimersByTimeAsync(0)
    expect(asked).toEqual(['/shown', ...[13, 12, 11, 10, 9, 8, 6, 5, 4, 3, 2, 1].map((page) => `/page/${page}`)])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not show an answer that was asked before the change', async ({ cache, answer }) => {
    const leave = cache.show('/a')
    leave()
    cache.outdate(() => true)
    await answer(0, 'before the change')
    expect(cache.get('/a').data).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells who listens when an answer came', async ({ cache, answer }) => {
    const heard: unknown[] = []
    cache.subscribe(() => heard.push(cache.get('/a').data))
    cache.show('/a')
    expect(heard).toEqual([])
    await answer(0, 1)
    expect(heard).toEqual([1])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells whoever waits that something came, and asks again for what failed', async ({ cache, asked, waiting }) => {
    const next = cache.next()
    expect(cache.next()).toBe(next)
    const came = cache.came()
    const coming = cache.ask('/a')
    waiting[0]?.reject(new ApiError(500, 'broken', 'broken'))
    await coming
    await next
    expect(cache.came()).toBe(came + 1)
    expect(cache.get('/a').error?.code).toBe('broken')

    cache.forgetFailed()
    expect(cache.get('/a').error).toBeNull()
    void cache.ask('/a')
    expect(asked).toEqual(['/a', '/a'])
  })
})
