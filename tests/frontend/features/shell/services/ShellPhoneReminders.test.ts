import { describe, expect, it as base, vi } from 'vitest'
import { type PhoneCall, stubPhone } from '../../../../plugins/stubs/phone'
import { stubWorker } from '../../../../plugins/stubWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  .extend('reminders', async () => {
    vi.resetModules()
    return (await import('@/frontend/features/shell/services/ShellPhoneReminders')).shellPhoneReminders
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
  it('gives every planned one an id of our own and its exact time', async ({ reminders, optionsOf }) => {
    await reminders.sync()
    expect(optionsOf('schedule')).toEqual({
      notifications: [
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
      ],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('replaces only its own notifications', async ({ reminders, optionsOf }) => {
    await reminders.sync()
    expect(optionsOf('cancel')).toEqual({ notifications: [{ id: 4_200_003 }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('schedules nothing while notifications are blocked', async ({ answering, phone, reminders }) => {
    phone.answers(answering({ checkPermissions: { display: 'denied' } }))
    await reminders.sync()
    expect(phone.methods()).not.toContain('schedule')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('only takes the old ones away when nothing is planned', async ({ worker, phone, reminders }) => {
    worker.answers(Response.json({ items: [] }))
    await reminders.sync()
    expect(phone.methods()).toEqual(['getPending', 'cancel'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for no exact alarm where Android does not allow one', async ({ answering, phone, reminders, optionsOf }) => {
    phone.answers(answering({ checkExactNotificationSetting: { exact_alarm: 'denied' } }))
    await reminders.sync()
    expect(optionsOf('schedule')).toMatchObject({
      notifications: [{ isExactNotification: false }, { isExactNotification: false }],
    })
  })
})
