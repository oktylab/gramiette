import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { activities } from '@/contracts/activities'
import { dataFiles } from '@/contracts/dataFiles'
import type { ActivityDetail } from '@/domain/activity'
import { fixesOf } from '../../builders/fixes'
import { openApp } from '../../support/openApp'
import { owner } from '../../support/person'

const DAY = '2026-11-02'
const STARTED = '2026-11-02T08:00:00.000Z'

describe('activities that are kept', () => {
  const app = openApp()

  async function walkAndGym(): Promise<void> {
    const walk = (await app.ask(activities.start, { body: { kind: 'walk', date: DAY, at: STARTED } })).item
    const fixes = fixesOf(300, (t) => ({ north: 1.4 * t }))
    const end = '2026-11-02T08:05:00.000Z'
    await app.ask(activities.finish, { params: { id: walk.id }, body: { at: end, fixes } })
    const gym = (await app.ask(activities.start, { body: { kind: 'gym', date: DAY, at: end } })).item
    const detail: ActivityDetail = { way: 'gym', v: 1, exercises: [{ id: 'squat', sets: [{ kg: 80, times: 8 }] }] }
    await app.ask(activities.change, { params: { id: gym.id }, body: { detail } })
    await app.ask(activities.finish, { params: { id: gym.id }, body: { at: '2026-11-02T08:20:00.000Z' } })
  }

  it('come back from an export as they were, the line of the route included', async () => {
    await walkAndGym()
    const query = { from: DAY, to: DAY }
    const { items: before } = await app.ask(activities.list, { query })
    const whole = await Promise.all(before.map(({ id }) => app.ask(activities.get, { params: { id } })))
    const file: unknown = JSON.parse((await app.file(dataFiles.export, { query: {} })).text)

    for (const { id } of before) await app.ask(activities.remove, { params: { id } })
    const { imported } = await app.ask(dataFiles.import, { body: file })
    expect(imported).toMatchObject({ activities: 2 })
    const after = await Promise.all(before.map(({ id }) => app.ask(activities.get, { params: { id } })))
    expect(after).toEqual(whole)
    expect(whole.some(({ item }) => item.track)).toBe(true)
  })

  it('are none in a file that was written before there were any', async () => {
    const { text } = await app.file(dataFiles.export, { query: {} })
    const older = { ...z.record(z.string(), z.unknown()).parse(JSON.parse(text)) }
    delete older.activities
    expect((await app.ask(dataFiles.import, { body: older })).imported).toMatchObject({ activities: 0 })
  })

  it('are not taken from a file somebody changed', async () => {
    await walkAndGym()
    const { text } = await app.file(dataFiles.export, { query: {} })
    const body: unknown = JSON.parse(text.replace('"kg": 80', '"kg": "eighty"'))
    expect(await app.refusal(dataFiles.import, { body })).toBe('bad_export')
  })

  it.each([
    ['a weight in words', '{"way":"gym","v":1,"exercises":[{"id":"squat","sets":[{"kg":"eighty","times":8}]}]}'],
    ['a set without a count', '{"way":"gym","v":1,"exercises":[{"id":"squat","sets":[{"kg":80}]}]}'],
    ['a length below nothing', '{"way":"pool","v":1,"poolM":25,"lengths":-1}'],
    ['no version', '{"way":"gym","exercises":[]}'],
    ['no way of recording', '{"v":1}'],
  ])('are refused by the database itself with %s', async (_what, detail) => {
    const { scope, user } = await owner()
    const row = sql`insert into activities (user_id, date, kind, started_at, detail)
      values (${user.id}, ${DAY}, 'gym', ${STARTED}, ${detail}::jsonb)`
    await expect(scope.db.execute(row)).rejects.toMatchObject({ cause: { code: '23514' } })
  })
})
