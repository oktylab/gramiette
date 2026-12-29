import { describe, expect, it as base, vi } from 'vitest'
import { type PhoneCall, stubPhone } from '../../plugins/stubs/phone'
import { stubWorker } from '../../plugins/stubWorker'

/**
 * `plan`: what the engine wants to be said; `worker`: the engine; `answering(changed)`: how a phone answers that allows
 * all and holds a notification of its own and an old one of ours; `phone`: such a one; `reminders`: the module as it is
 * after a start of the app; `optionsOf(method)`: what the phone was asked with
 */
const it = base
  .extend('plan', [
    { at: '2026-10-20T08:00:00.000Z', title: 'Weigh in', body: 'Before breakfast' },
    { at: '2026-10-20T20:30:00.000Z', title: 'Water', body: '750 ml of 2 l' },
  ])
  .extend('worker', { auto: true }, ({ plan }) => {
    const worker = stubWorker()
    worker.answers(Response.json({ items: plan }))
    return worker
  })
  .extend('answering', () => (changed: Record<string, unknown> = {}) => {
    const answers: Record<string, unknown> = {
      getPending: { notifications: [{ id: 7 }, { id: 4_200_003 }] },
      checkPermissions: { display: 'granted' },
      checkExactNotificationSetting: { exact_alarm: 'granted' },
      ...changed,
    }
    return ({ method }: PhoneCall): unknown => answers[method] ?? {}
  })
  .extend('phone', { auto: true }, ({ answering }) => {
    const phone = stubPhone('LocalNotifications')
    phone.answers(answering())
    return phone
  })
  .extend('reminders', () => {
    vi.resetModules()
    return import('@/page/native/nativeReminders')
  })
  .extend(
    'optionsOf',
    ({ phone }) =>
      (method: string): object | undefined =>
        phone.calls.find((call) => call.method === method)?.options,
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('nativeReminders', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives every planned one an id of our own and its exact time', ({ plan, reminders }) => {
    expect(reminders.toNotifications(plan, true)).toEqual([
      {
        id: 4_200_000,
        title: 'Weigh in',
        body: 'Before breakfast',
        schedule: { at: '2026-10-20T08:00:00.000Z', allowWhileIdle: true },
      },
      {
        id: 4_200_001,
        title: 'Water',
        body: '750 ml of 2 l',
        schedule: { at: '2026-10-20T20:30:00.000Z', allowWhileIdle: true },
      },
    ])
    expect([4_200_000, 4_200_001, 7].map(reminders.isOurReminder)).toEqual([true, true, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('replaces only its own notifications', async ({ plan, reminders, optionsOf }) => {
    await reminders.syncReminders()
    expect(optionsOf('cancel')).toEqual({ notifications: [{ id: 4_200_003 }] })
    expect(optionsOf('schedule')).toEqual({ notifications: reminders.toNotifications(plan, true) })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('schedules nothing while notifications are blocked', async ({ answering, phone, reminders }) => {
    phone.answers(answering({ checkPermissions: { display: 'denied' } }))
    await reminders.syncReminders()
    expect(phone.methods()).not.toContain('schedule')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('only takes the old ones away when nothing is planned', async ({ worker, phone, reminders }) => {
    worker.answers(Response.json({ items: [] }))
    await reminders.syncReminders()
    expect(phone.methods()).toEqual(['getPending', 'cancel'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for no exact alarm where Android does not allow one', async ({ answering, phone, reminders, optionsOf }) => {
    phone.answers(answering({ checkExactNotificationSetting: { exact_alarm: 'denied' } }))
    await reminders.syncReminders()
    expect(optionsOf('schedule')).toMatchObject({
      notifications: [{ isExactNotification: false }, { isExactNotification: false }],
    })
  })
})
