import { describe, expect } from 'vitest'
import { activities } from '@/contracts/activities'
import type { ActivityDetail, ActivityKind } from '@/domain/activity'
import { it } from '../../plugins/it/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts only the time the clock ran', async ({ at, start, change, finish }) => {
    const { id } = await start('gym')
    // ten minutes, a break of five, then five more
    await change(id, { seconds: 600, goingSince: null })
    await change(id, { goingSince: at(15) })
    expect(await finish(id, { at: at(20) })).toMatchObject({ seconds: 900, goingSince: null, finishedAt: at(20) })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the distance of a pool, until the person says better', async ({ at, start, change, finish }) => {
    const { id } = await start('swim')
    await change(id, { detail: { way: 'pool', v: 1, poolM: 25, lengths: 12 } })
    expect(await finish(id, { at: at(10) })).toMatchObject({ distanceM: 300 })
    expect(await change(id, { distanceM: 320 })).toMatchObject({ distanceM: 320 })
    expect(await change(id, { name: 'Before work' })).toMatchObject({ distanceM: 320, name: 'Before work' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a week, 1000 kg and 1000 times', async ({ start, change }) => {
    const { id } = await start('gym')
    const most = {
      seconds: 604_800,
      detail: {
        way: 'gym' as const,
        v: 1 as const,
        exercises: [{ id: 'squat' as const, sets: [{ kg: 1000, times: 1000 }] }],
      },
    }
    expect(await change(id, most)).toMatchObject(most)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a weight below nothing', { id: 'squat', sets: [{ kg: -5, times: 8 }] }],
    ['a weight in words', { id: 'squat', sets: [{ kg: 'eighty', times: 8 }] }],
    ['1000.5 kg', { id: 'squat', sets: [{ kg: 1000.5, times: 8 }] }],
    ['a set without a count', { id: 'squat', sets: [{ kg: 80 }] }],
    ['an exercise nobody knows', { id: 'curling', sets: [] }],
    ['an own exercise without a name', { id: 'own', sets: [] }],
  ] as const)('refuses %s', async ([, exercise], { app, start }) => {
    const { id } = await start('gym')
    const body = { detail: { way: 'gym', v: 1, exercises: [exercise] } }
    expect(await app.refusal(activities.change, { params: { id }, body })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['the way of another kind', { detail: { way: 'reps', v: 1, sets: [10] } }],
    ['a version to come', { detail: { way: 'gym', v: 2, exercises: [] } }],
    ['a week and a second', { seconds: 604_801 }],
    ['time below nothing', { seconds: -1 }],
    ['an empty name', { name: ' ' }],
  ] as const)('refuses %s', async ([, body], { app, start }) => {
    const { id } = await start('gym')
    expect(await app.refusal(activities.change, { params: { id }, body })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('finish', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, ActivityKind, ActivityDetail, number | null]>([
    ['nothing at all', 'gym', { way: 'gym', v: 1, exercises: [] }, null],
    ['one length', 'swim', { way: 'pool', v: 1, poolM: 25, lengths: 1 }, 25],
    ['one push-up', 'pushups', { way: 'reps', v: 1, sets: [1] }, null],
    ['one round', 'rope', { way: 'rounds', v: 1, rounds: [9] }, null],
  ])('keeps %s', async ([, kind, detail, distanceM], { app, at, start, finish }) => {
    const { id } = await start(kind)
    await app.ask(activities.change, { params: { id }, body: { detail: detail } })
    expect(await finish(id, { at: at(0, 10) })).toMatchObject({ detail, distanceM, seconds: 10, finishedAt: at(0, 10) })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('reopen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on without the time in between', async ({ app, at, start, finish }) => {
    const { id } = await start('gym')
    await finish(id, { at: at(10) })
    const { item } = await app.ask(activities.reopen, { params: { id }, body: { at: at(12) } })
    expect(item).toMatchObject({ finishedAt: null, goingSince: at(12), seconds: 600 })
    expect(await finish(id, { at: at(13) })).toMatchObject({ seconds: 660 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not go on while another one does', async ({ app, at, start, finish }) => {
    const { id } = await start('gym')
    await finish(id, { at: at(10) })
    await start('walk', 11)
    expect(await app.refusal(activities.reopen, { params: { id }, body: { at: at(12) } })).toBe('activity_going')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, finish, reopen and cut, asked wrongly', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['change', { name: 'x' }, { name: 5 }],
    ['finish', { at: '2026-11-02T08:01:00.000Z' }, { at: 'now' }],
    ['reopen', { at: '2026-11-02T08:01:00.000Z' }, { at: 'now' }],
    ['cut', { from: 0, to: 1 }, { from: 1, to: 1 }],
  ] as const)(
    '%s refuses an activity nobody has, a wrong value and what is no JSON',
    async ([name, right, wrong], { app, start }) => {
      const { id } = await start('gym')
      const nobody = { id: '00000000-0000-4000-8000-000000000000' }
      expect(await app.refusal(activities[name], { params: nobody, body: right })).toBe('not_found')
      expect(await app.refusal(activities[name], { params: { id }, body: wrong })).toBe('invalid_input')
      expect(await app.refusal(activities[name], { params: { id } })).toBe('invalid_json')
    },
  )
})
