import { MutationObserver, QueryObserver } from '@tanstack/react-query'
import { describe, expect } from 'vitest'
import { bodyMutations } from '@/frontend/queries/bodyMutations'
import { bodyQueries } from '@/frontend/queries/bodyQueries'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { queryClient } from '@/frontend/queries/queryClient'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { it } from '../../plugins/it/engine'
import { settled } from '../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the client of the app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks again for what a change made old, and for nothing else', async ({ asked }) => {
    const readings = new QueryObserver(
      queryClient,
      bodyQueries.readings({ from: '2026-12-01', to: '2026-12-30' }),
    ).subscribe(() => undefined)
    const day = new QueryObserver(queryClient, diaryQueries.day('2026-12-30')).subscribe(() => undefined)
    for (const question of [...asked]) await question.answer({ items: [] })
    asked.length = 0
    const saved = new MutationObserver(queryClient, bodyMutations.add()).mutate([
      { date: '2026-12-30', kind: 'weight', value: 70 },
    ])
    await settled()
    await asked[0]?.answer({ item: {} })
    await saved
    await settled()
    expect(asked.map(({ name }) => name)).toEqual(['POST readings', 'GET readings?from=2026-12-01&to=2026-12-30'])
    readings()
    day()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what was refused, and a quiet change says nothing', async ({ asked }) => {
    const add = async (isQuiet: boolean): Promise<void> => {
      const options = { ...bodyMutations.add(), meta: { invalidates: [], isQuiet } }
      const saved = new MutationObserver(queryClient, options).mutate([
        { date: '2026-12-30', kind: 'weight', value: 70 },
      ])
      const refused = saved.then(
        () => null,
        ({ message }: Error) => message,
      )
      await settled()
      await asked.at(-1)?.refuse('internal')
      expect(await refused).toBe('internal')
    }
    await add(true)
    expect(noticeToasts.now()).toBeNull()
    await add(false)
    expect(noticeToasts.now()).toMatchObject({ bad: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works without a network, tries nothing twice by itself, and forgets nothing it was told', () => {
    const { queries, mutations } = queryClient.getDefaultOptions()
    expect(queries).toMatchObject({
      networkMode: 'always',
      retry: false,
      refetchOnWindowFocus: false,
      gcTime: Infinity,
    })
    expect(mutations).toMatchObject({ networkMode: 'always' })
  })
})
