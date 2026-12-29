import { describe, expect } from 'vitest'
import { activities } from '@/contracts/activities'
import { it } from './ActivityService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps one that nothing recorded, on the day and at the time it is for', async ({ app }) => {
    const swim = {
      kind: 'swim' as const,
      name: 'Morning swim',
      date: '2026-10-30',
      startedAt: '2026-10-30T07:00:00.000Z',
      seconds: 1800,
      detail: { way: 'pool' as const, v: 1 as const, poolM: 25, lengths: 40 },
      distanceM: null,
    }
    const { item } = await app.ask(activities.add, { body: swim })
    // 40 lengths of 25 m, and half an hour from 7 o'clock
    expect(item).toMatchObject({ ...swim, distanceM: 1000, finishedAt: '2026-10-30T07:30:00.000Z', goingSince: null })
    const { items } = await app.ask(activities.list, { query: { from: '2026-10-30', to: '2026-10-30' } })
    expect(items.map(({ id }) => id)).toEqual([item.id])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the distance somebody typed, also while another one goes on', async ({ app, date, at, start }) => {
    const gym = await start('gym')
    const detail = { way: 'route' as const, v: 1 as const, outline: [], bySlope: [] }
    const run = { kind: 'run' as const, name: null, date, startedAt: at(0), seconds: 1500, detail, distanceM: 5000 }
    expect((await app.ask(activities.add, { body: run })).item).toMatchObject({ distanceM: 5000, track: null })
    expect((await app.ask(activities.going, {})).item?.id).toBe(gym.id)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a detail of another kind', { detail: { way: 'gym', v: 1, exercises: [] } }],
    ['a day that does not exist', { date: '2026-02-30' }],
    ['less than no distance', { distanceM: -1 }],
  ] as const)('refuses %s', async ([, wrong], { app, date, at }) => {
    const detail = { way: 'route', v: 1, outline: [], bySlope: [] }
    const run = { kind: 'run', name: null, date, startedAt: at(0), seconds: 1500, detail, distanceM: null }
    expect(await app.refusal(activities.add, { body: { ...run, ...wrong } })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses what is no JSON', async ({ app }) => {
    expect(await app.refusal(activities.add, {})).toBe('invalid_json')
  })
})
