import { describe, expect } from 'vitest'
import { activities, type GoingActivity } from '@/shared/schemas/activity/activities'
import { it as base } from '../../plugins/it/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('going', ({ app }) => async (): Promise<GoingActivity | null> => {
  return (await app.ask(activities.going, {})).item
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an activity that goes on', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept from its first second, stands in a break, and is the only one until it is finished', async ({
    app,
    date,
    at,
    straight,
    start,
    clock,
    going,
    finish,
  }) => {
    expect(await going()).toBeNull()
    const item = await start()
    expect(item).toEqual({ id: item.id, date, startedAt: at(0), goingSince: at(0), seconds: 0 })
    expect(await going()).toEqual(item)
    expect(await app.refusal(activities.start, { body: { date, at: at(1) } })).toBe('activity_going')

    const paused = await clock(item.id, { seconds: 600, goingSince: null })
    expect(paused).toEqual({ ...item, seconds: 600, goingSince: null })
    expect(await clock(item.id, { seconds: 600, goingSince: at(15) })).toMatchObject({ goingSince: at(15) })
    expect(await going()).toMatchObject({ seconds: 600, goingSince: at(15) })

    await finish(item.id, at(16), straight(300))
    expect(await going()).toBeNull()
    expect((await start(20)).startedAt).toBe(at(20))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is discarded and comes back with its time, standing, unless another one goes on by then', async ({
    app,
    start,
    clock,
    going,
  }) => {
    const { id } = await start()
    const paused = await clock(id, { seconds: 600, goingSince: null })
    await app.ask(activities.remove, { params: { id } })
    expect(await going()).toBeNull()
    expect(await app.ask(activities.restoreGoing, { body: paused })).toEqual({ item: paused })
    expect(await going()).toEqual(paused)
    await app.ask(activities.remove, { params: { id } })
    await start(11)
    expect(await app.refusal(activities.restoreGoing, { body: paused })).toBe('activity_going')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be one that was finished, without the time in between', async ({ app, at, start, going, walked }) => {
    const { id } = await walked()
    const again = { params: { id }, body: { seconds: 540, at: at(12) } }
    const { item } = await app.ask(activities.reopen, again)
    expect(item).toMatchObject({ id, startedAt: at(0), goingSince: at(12), seconds: 540 })
    expect(await going()).toEqual(item)
    await app.ask(activities.remove, { params: { id } })
    const other = await walked()
    await start(11)
    expect(await app.refusal(activities.reopen, { ...again, params: { id: other.id } })).toBe('activity_going')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a time that cannot be, and knows nothing of one that is not there', async ({
    app,
    date,
    at,
    start,
    going,
  }) => {
    for (const wrong of [{ date: '2026-02-30' }, { at: 'this morning' }])
      expect
        .soft(await app.refusal(activities.start, { body: { date, at: at(0), ...wrong } }), JSON.stringify(wrong))
        .toBe('invalid_input')
    const item = await start()
    const params = { id: item.id }
    for (const seconds of [604_801, -1])
      expect
        .soft(await app.refusal(activities.clock, { params, body: { seconds, goingSince: null } }), `${seconds}`)
        .toBe('invalid_input')
    expect(await app.refusal(activities.restoreGoing, { body: { ...item, seconds: 'long' } })).toBe('invalid_input')
    const rights = [
      [activities.clock, { seconds: 1, goingSince: null }],
      [activities.finish, { at: at(1), along: {} }],
      [activities.reopen, { seconds: 1, at: at(1) }],
      [activities.change, { kind: 'bike' }],
      [activities.correct, { corrections: [] }],
    ] as const
    for (const [endpoint, body] of rights) {
      expect
        .soft(
          await app.refusal(endpoint, { params: { id: '00000000-0000-4000-8000-000000000000' }, body }),
          endpoint.path,
        )
        .toBe('not_found')
      const wrong = { at: 'now', kind: 'swim' }
      expect.soft(await app.refusal(endpoint, { params, body: wrong }), endpoint.path).toBe('invalid_input')
    }
    expect(await going()).toEqual(item)
  })
})
