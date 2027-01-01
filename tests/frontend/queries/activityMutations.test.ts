import { MutationObserver } from '@tanstack/react-query'
import { describe, expect, it as base } from 'vitest'

import { activityMutations } from '@/frontend/queries/activityMutations'
import { mapAlongQueries } from '@/frontend/queries/mapAlongQueries'
import { queryClient } from '@/frontend/queries/queryClient'
import { settled, stubEngine } from '../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('asked', () => stubEngine())
  .extend('leaveOut', () => async (from: number, to: number, id = 'walk'): Promise<void> => {
    const { mutate } = new MutationObserver(queryClient, activityMutations.correct(id))
    queryClient.setQueryData(mapAlongQueries.saved(id).queryKey, {})
    mutate([{ from, to, is: 'break' }]).catch(() => undefined)
    await settled()
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way put right', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is worked out for the first of quick taps and for the last, as each takes a phone a second', async ({
    asked,
    leaveOut,
  }) => {
    await leaveOut(0, 10)
    await leaveOut(0, 20)
    await leaveOut(0, 30)
    await asked[0]?.answer({ item: {} })
    expect(asked.map(({ body }) => body)).toEqual([
      { corrections: [{ from: 0, to: 10, is: 'break' }], along: {} },
      { corrections: [{ from: 0, to: 30, is: 'break' }], along: {} },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is worked out for each of several ways, as only a tap on the same way overtakes one', async ({
    asked,
    leaveOut,
  }) => {
    await leaveOut(0, 10, 'walk')
    await leaveOut(0, 20, 'ride')
    await leaveOut(0, 30, 'run')
    await asked[0]?.answer({ item: {} })
    await asked[1]?.answer({ item: {} })
    expect(asked.filter(({ body }) => body).map(({ name }) => name.split('/')[1])).toEqual(['walk', 'ride', 'run'])
  })
})
