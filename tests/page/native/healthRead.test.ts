import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type * as HealthRead from '@/page/native/healthRead'
import { type PhoneCall, refuse, stubPhone, type StubbedPhone } from '../../stubs/phone'
import { stubWorker, type StubbedWorker } from '../../support/stubWorker'

const AT = '2026-12-28T07:10:00'
const READINGS = {
  weight: [
    { at: AT, value: 80.1, id: 'a', app: 'Scale A' },
    { at: AT, value: 81, id: 'b', app: 'Scale B' },
  ],
  bodyFat: [],
}

let phone: StubbedPhone
let worker: StubbedWorker
let health: typeof HealthRead

const handedOver = (): unknown[] => worker.asked.filter(({ path }) => path.endsWith('/health')).map(({ body }) => body)

function available({ method }: PhoneCall): unknown {
  if (method === 'status') return { status: 'available' }
  return method === 'requestPermissions' ? { granted: true } : READINGS
}

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9), toFake: ['Date'] })
  worker = stubWorker()
  worker.answers(Response.json({ changed: { weight: 1, bodyFat: 0 } }))
  phone = stubPhone('Health')
  phone.answers(available)
  health = await import('@/page/native/healthRead')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('asks for reading only, and reads nothing before that', async () => {
  expect(await health.syncReadings()).toBe(0)
  expect(phone.calls).toEqual([])
  expect(await health.enableHealthRead()).toBe('on')
  await health.syncReadings()
  expect(phone.calls).toEqual([
    { plugin: 'Health', method: 'status', options: { what: 'read' } },
    { plugin: 'Health', method: 'requestPermissions', options: { what: 'read' } },
    { plugin: 'Health', method: 'readings', options: { date: '2026-11-28' } },
  ])
})

it('hands the same readings over once', async () => {
  await health.enableHealthRead()
  await health.syncReadings()
  await health.syncReadings()
  expect(handedOver()).toEqual([
    {
      weight: [
        { at: AT, value: 80.1, app: 'Scale A' },
        { at: AT, value: 81, app: 'Scale B' },
      ],
      bodyFat: [],
    },
  ])
})

it('can believe one app only', async () => {
  await health.enableHealthRead()
  await health.syncReadings()
  health.readOnlyFrom('b')
  await health.syncReadings()
  expect(handedOver().at(-1)).toMatchObject({ weight: [{ value: 81 }] })
})

it('notices that the permission was taken back', async () => {
  await health.enableHealthRead()
  await health.syncReadings()
  phone.answers(() => refuse('permission'))
  expect(await health.syncReadings()).toBe(0)
  expect(JSON.parse(phone.stored.get('app-health-read') ?? '')).toMatchObject({ on: true, blocked: true })
})

it('stays off when the person says no', async () => {
  phone.answers((call) => (call.method === 'requestPermissions' ? { granted: false } : available(call)))
  expect(await health.enableHealthRead()).toBe('denied')
  expect(await health.syncReadings()).toBe(0)
})
