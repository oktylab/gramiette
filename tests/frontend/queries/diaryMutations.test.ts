import { MutationObserver } from '@tanstack/react-query'
import { afterEach, describe, expect } from 'vitest'
import type { DayTag } from '@/shared/enums/days'
import type { DayInput } from '@/shared/schemas/diary/days'
import { diary } from '@/shared/schemas/diary/diary'
import { ask } from '@/frontend/services/api/apiRequest'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { queryClient } from '@/frontend/queries/queryClient'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { it as base } from '../../plugins/it'
import { pageOnEngine } from '../../plugins/pageOnEngine'
import { settled, stubEngine } from '../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', () => '2026-12-30')
  .extend('stored', async ({ app: _app, date }) => {
    pageOnEngine()
    await queryClient.query(diaryQueries.day(date))
  })
  .extend('tap', ({ date }) => (change: DayInput): Promise<unknown> => {
    const day = new MutationObserver(queryClient, diaryMutations.changeDay(date))
    return day.mutate(change).catch(() => undefined)
  })
  .extend(
    'tags',
    ({ date }) =>
      (): string[] | undefined =>
        queryClient.getQueryData(diaryQueries.day(date).queryKey)?.day.tags,
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a day changed by taps', () => {
  afterEach(() => noticeToasts.remove())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every one of four quick taps, on the screen at once and then in the database', async ({
    stored: _stored,
    date,
    tap,
    tags,
  }) => {
    const wanted: DayTag[][] = [['salty'], ['salty', 'travel'], ['salty', 'travel', 'sick'], ['travel', 'sick']]
    const taps = wanted.map((next) => tap({ tags: next }))
    await settled()
    expect(tags()).toEqual(['travel', 'sick'])
    await Promise.all(taps)
    const stored = await ask(diary.get, { params: { date } })
    expect(stored.day.tags).toEqual(['travel', 'sick'])
    expect(tags()).toEqual(['travel', 'sick'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes one after the other', async ({ tap }) => {
    const asked = stubEngine()
    void tap({ tags: ['salty'] })
    void tap({ status: 'complete' })
    await settled()
    expect(asked).toHaveLength(1)
    await asked[0]?.answer({ item: {} })
    expect(asked.map(({ body }) => body)).toEqual([{ tags: ['salty'] }, { status: 'complete' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back to what was there when it is refused, and says so once', async ({ stored: _stored, tap, tags }) => {
    const before = tags()
    const asked = stubEngine()
    void tap({ tags: ['salty'] })
    await settled()
    expect(tags()).toEqual(['salty'])
    await asked[0]?.refuse('internal')
    expect(tags()).toEqual(before)
    expect(noticeToasts.now()).toMatchObject({ bad: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves a newer tap on the screen when an older one is refused', async ({ stored: _stored, tap, tags }) => {
    const asked = stubEngine()
    void tap({ tags: ['salty'] })
    void tap({ tags: ['salty', 'travel'] })
    await settled()
    await asked[0]?.refuse('internal')
    expect(tags()).toEqual(['salty', 'travel'])
  })
})
