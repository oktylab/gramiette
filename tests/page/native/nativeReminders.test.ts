import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type * as NativeReminders from '@/page/native/nativeReminders'
import { type PhoneCall, stubPhone, type StubbedPhone } from '../../stubs/phone'
import { stubWorker, type StubbedWorker } from '../../support/stubWorker'

const PLAN = [
  { at: '2026-10-20T08:00:00.000Z', title: 'Weigh in', body: 'Before breakfast' },
  { at: '2026-10-20T20:30:00.000Z', title: 'Water', body: '750 ml of 2 l' },
]
const FIRST_ID = 4_200_000
const NOT_OURS = 7

const ALLOWED: Record<string, unknown> = {
  getPending: { notifications: [{ id: NOT_OURS }, { id: FIRST_ID + 3 }] },
  checkPermissions: { display: 'granted' },
  checkExactNotificationSetting: { exact_alarm: 'granted' },
}

let phone: StubbedPhone
let worker: StubbedWorker

const load = (): Promise<typeof NativeReminders> => import('@/page/native/nativeReminders')
const answering =
  (changed: Record<string, unknown> = {}) =>
  ({ method }: PhoneCall): unknown =>
    ({ ...ALLOWED, ...changed })[method] ?? {}
const optionsOf = (method: string): object | undefined => phone.calls.find((call) => call.method === method)?.options

beforeEach(() => {
  vi.resetModules()
  worker = stubWorker()
  worker.answers(Response.json({ items: PLAN }))
  phone = stubPhone('LocalNotifications')
  phone.answers(answering())
})
afterEach(() => vi.unstubAllGlobals())

it('gives every planned one an id of our own and its exact time', async () => {
  const { isOurReminder, toNotifications } = await load()
  expect(toNotifications(PLAN, true)).toEqual([
    {
      id: FIRST_ID,
      title: 'Weigh in',
      body: 'Before breakfast',
      schedule: { at: '2026-10-20T08:00:00.000Z', allowWhileIdle: true },
    },
    {
      id: FIRST_ID + 1,
      title: 'Water',
      body: '750 ml of 2 l',
      schedule: { at: '2026-10-20T20:30:00.000Z', allowWhileIdle: true },
    },
  ])
  expect([FIRST_ID, FIRST_ID + 1, NOT_OURS].map(isOurReminder)).toEqual([true, true, false])
})

it('replaces only its own notifications', async () => {
  const { syncReminders, toNotifications } = await load()
  await syncReminders()
  expect(optionsOf('cancel')).toEqual({ notifications: [{ id: FIRST_ID + 3 }] })
  expect(optionsOf('schedule')).toEqual({ notifications: toNotifications(PLAN, true) })
})

it('schedules nothing while notifications are blocked', async () => {
  phone.answers(answering({ checkPermissions: { display: 'denied' } }))
  const { syncReminders } = await load()
  await syncReminders()
  expect(phone.methods()).not.toContain('schedule')
})

it('only takes the old ones away when nothing is planned', async () => {
  worker.answers(Response.json({ items: [] }))
  const { syncReminders } = await load()
  await syncReminders()
  expect(phone.methods()).toEqual(['getPending', 'cancel'])
})

it('asks for no exact alarm where Android does not allow one', async () => {
  phone.answers(answering({ checkExactNotificationSetting: { exact_alarm: 'denied' } }))
  const { syncReminders } = await load()
  await syncReminders()
  expect(optionsOf('schedule')).toMatchObject({
    notifications: [{ isExactNotification: false }, { isExactNotification: false }],
  })
})
