import { eq, sql } from 'drizzle-orm'
import { describe, expect } from 'vitest'
import { ZodError } from 'zod'
import { records } from '@/backend/database/tables/records'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { TransferRepository } from '@/backend/repositories/profile/TransferRepository'
import { CHECK_IN, EACH_RECORD, GOAL, TYPED } from '../../../plugins/builders/records'
import { it as base } from '../../../plugins/it/scope'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('repository', ({ scope }) => scope.use(RecordRepository))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('put', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(EACH_RECORD.map((data) => [data.kind, data] as const))(
    'keeps a record of the kind %s as it was given',
    async ([kind, data], { repository, userId }) => {
      expect(await repository.put(userId, '2026-10-16', data)).toMatchObject({ date: '2026-10-16', ...data })
      expect(await repository.list(userId, [kind])).toMatchObject([data])
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, object]>([
    ['a weight over what anybody weighs', { kind: 'weight', value: 401, ...TYPED }],
    ['a weight under it', { kind: 'weight', value: 19, ...TYPED }],
    ['a waist of nothing', { kind: 'waist', value: 0, ...TYPED }],
    ['a waist in words', { kind: 'waist', value: 'slim', ...TYPED }],
    ['a reading from nowhere', { kind: 'weight', value: 80, ...TYPED, source: 'guess' }],
    ['no skipped reading', { kind: 'scaleSkip', readings: [] }],
    ['a skipped waist', { kind: 'scaleSkip', readings: ['waist'] }],
    ['a day of an unknown status', { kind: 'day', status: 'half', tags: [], note: null }],
    ['targets without their source', { kind: 'targets', targets: { energy: 2000 } }],
    ['a goal that loses upwards', { ...GOAL, pctPerWeek: 0.5 }],
    ['a goal that holds and loses', { ...GOAL, aim: 'maintain' }],
    ['a goal with two paces', { ...GOAL, kcalPerDay: 1800 }],
    ['a day to reach nothing on', { ...GOAL, targetKg: null }],
    ['a check-in nobody answered', { ...CHECK_IN, status: null }],
    ['a kind nobody knows', { kind: 'shoe', value: 42 }],
    ['no kind', { value: 42 }],
  ])('refuses %s', async ([, data], { scope, userId }) => {
    const add = scope.use(TransferRepository).add('records', [{ userId, date: '2026-10-16', data }])
    await expect(add).rejects.toBeInstanceOf(ZodError)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a row somebody wrote past the shapes', async ({ scope, repository, userId }) => {
    await repository.put(userId, '2026-10-16', { kind: 'weight', value: 82, ...TYPED })
    await scope.db
      .update(records)
      .set({ data: sql`jsonb_set(data, '{value}', '820')` })
      .where(eq(records.userId, userId))
    await expect(repository.list(userId, ['weight'])).rejects.toThrow('Nobody measures that')
  })
})
