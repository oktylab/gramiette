import { beforeEach, describe, expect, it as base, vi } from 'vitest'
import { readings } from '@/shared/schemas/body/readings'
import { type PhoneCall, refuse, stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('available', () => ({ method }: PhoneCall): unknown => {
    if (method === 'status') return { status: 'available' }
    if (method === 'requestPermissions') return { granted: true }
    const at = '2026-12-28T07:10:00'
    const weight = [
      { at, value: 80.1, id: 'a', app: 'Scale A' },
      { at, value: 81, id: 'b', app: 'Scale B' },
    ]
    return { weight, bodyFat: [] }
  })
  .extend('worker', { auto: true }, () => {
    const worker = stubWorker()
    worker.answers(Response.json({ weight: 1, bodyFat: 0 }))
    return worker
  })
  .extend('phone', { auto: true }, ({ available }) => {
    const phone = stubPhone('Health')
    phone.answers(available)
    return phone
  })
  .extend('health', async () => {
    vi.resetModules()
    return (await import('@/frontend/services/phone/PhoneScale')).phoneScale
  })
  .extend(
    'handedOver',
    ({ worker }) =>
      (): unknown[] =>
        worker.asked.filter(({ path }) => path === readings.import.path).map(({ body }) => body),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('healthRead', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 28, 9), toFake: ['Date'] }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for reading only, and reads nothing before that', async ({ phone, health }) => {
    expect(await health.sync()).toBe(0)
    expect(phone.calls).toEqual([])
    expect(await health.enable()).toBe('on')
    await health.sync()
    expect(phone.calls).toEqual([
      { plugin: 'Health', method: 'status', options: { what: 'read' } },
      { plugin: 'Health', method: 'requestPermissions', options: { what: 'read' } },
      { plugin: 'Health', method: 'readings', options: { date: '2026-11-28' } },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('hands the same readings over once', async ({ health, handedOver }) => {
    await health.enable()
    await health.sync()
    await health.sync()
    expect(handedOver()).toEqual([
      {
        weight: [
          { at: '2026-12-28T07:10:00', value: 80.1, app: 'Scale A' },
          { at: '2026-12-28T07:10:00', value: 81, app: 'Scale B' },
        ],
        bodyFat: [],
      },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can believe one app only', async ({ health, handedOver }) => {
    await health.enable()
    await health.sync()
    health.readOnlyFrom('b')
    await health.sync()
    expect(handedOver().at(-1)).toMatchObject({ weight: [{ value: 81 }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('notices that the permission was taken back', async ({ phone, health }) => {
    await health.enable()
    await health.sync()
    phone.answers(() => refuse('permission'))
    expect(await health.sync()).toBe(0)
    expect(JSON.parse(phone.stored.get('app-health-read') ?? '')).toMatchObject({ on: true, blocked: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays off when the person says no', async ({ available, phone, health }) => {
    phone.answers((call) => (call.method === 'requestPermissions' ? { granted: false } : available(call)))
    expect(await health.enable()).toBe('denied')
    expect(await health.sync()).toBe(0)
  })
})
