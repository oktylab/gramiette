import { MutationObserver } from '@tanstack/react-query'
import { describe, expect } from 'vitest'
import type { ProfileInput, User } from '@/shared/schemas/profile/profile'
import { profileMutations } from '@/frontend/queries/profileMutations'
import { profileQueries } from '@/frontend/queries/profileQueries'
import { queryClient } from '@/frontend/queries/queryClient'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { userOf } from '../../plugins/builders/users'
import { it as base } from '../../plugins/it/engine'
import { settled } from '../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('shown', () => (): User | undefined => queryClient.getQueryData(profileQueries.get().queryKey)?.item)
  .extend('user', (): User => {
    const user = userOf()
    queryClient.setQueryData(profileQueries.get().queryKey, { item: user })
    return user
  })
  .extend('change', ({ user: _user }) => async (input: ProfileInput): Promise<void> => {
    new MutationObserver(queryClient, profileMutations.change()).mutate(input).catch(() => undefined)
    await settled()
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a change of the profile', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows at once, and the answer stays', async ({ change, shown, asked, user }) => {
    await change({ theme: 'dark' })
    expect(shown()?.theme).toBe('dark')
    await asked[0]?.answer({ item: { ...user, theme: 'dark', updatedAt: '2026-12-30T00:00:00.000Z' } })
    expect(shown()?.updatedAt).toBe('2026-12-30T00:00:00.000Z')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes one after the other when taps are quick, and no older answer shows', async ({
    change,
    shown,
    asked,
    user,
  }) => {
    await change({ theme: 'dark' })
    await change({ energyUnit: 'kj' })
    expect(asked).toHaveLength(1)
    await asked[0]?.answer({ item: { ...user, theme: 'dark' } })
    expect(shown()).toMatchObject({ theme: 'dark', energyUnit: 'kj' })
    expect(asked.map(({ body }) => body)).toEqual([{ theme: 'dark' }, { energyUnit: 'kj' }])
    await asked[1]?.answer({ item: { ...user, theme: 'dark', energyUnit: 'kj' } })
    expect(shown()).toMatchObject({ theme: 'dark', energyUnit: 'kj' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back when it is refused, and says so', async ({ change, shown, asked }) => {
    await change({ theme: 'dark' })
    await asked[0]?.refuse('invalid_input')
    expect(shown()?.theme).toBe('system')
    expect(noticeToasts.now()).toMatchObject({ bad: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves a newer tap on the screen when it is refused, and then shows what is stored', async ({
    change,
    shown,
    asked,
    user,
  }) => {
    await change({ theme: 'dark', energyUnit: 'kj' })
    await change({ theme: 'light' })
    await asked[0]?.refuse('invalid_input')
    expect(shown()?.theme).toBe('light')
    await asked[1]?.answer({ item: { ...user, theme: 'light' } })
    expect(shown()).toMatchObject({ theme: 'light', energyUnit: user.energyUnit })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the targets corrected when it moves the plan, and only then', async ({ change, asked, user }) => {
    await change({ birthYear: 1990 })
    expect(asked[0]?.name).toMatch(/^POST profile\/correct\?date=/)
    await asked[0]?.answer({ user, target: null })
    await change({ theme: 'dark' })
    expect(asked.at(-1)?.name).toBe('PATCH profile')
  })
})
