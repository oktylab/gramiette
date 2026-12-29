import { describe, expect, it as base, vi } from 'vitest'
import type { DiaryDay } from '@/contracts/diary'
import { allowHealth, disableHealth, enableHealth, healthEnabled, syncDayToHealth } from '@/page/native/health/health'
import { refuse, stubPhone } from '../../../plugins/stubs/phone'

type Eaten = DiaryDay['totals']['totals']

/** `phone`: one with Health Connect, on 20 October 2026; `dayWith(date, eaten, water)`: a day of the diary */
const it = base
  .extend('phone', () => {
    vi.useFakeTimers({ now: new Date(2026, 9, 20, 13), toFake: ['Date'] })
    return stubPhone('Health')
  })
  .extend('dayWith', () => (date: string, eaten: Eaten, water = 0): Parameters<typeof syncDayToHealth>[0] => {
    const nothing = { totals: {}, flags: {}, missing: {}, count: 0 }
    return {
      date,
      totals: { ...nothing, totals: eaten },
      drinks: { ml: water, mealMl: 0, entries: [], subtotal: nothing },
    }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('enableHealth and allowHealth, the switch', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [{ status: 'available', granted: true }, 'on', true],
    [{ status: 'available', granted: false }, 'denied', false],
    [{ status: 'unsupported' }, 'unavailable', false],
  ] as const)('with %o it is %s', async ([answer, access, isOn], { phone }) => {
    phone.answers(() => answer)
    expect(await enableHealth()).toBe(access)
    expect(healthEnabled()).toBe(isOn)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['missing', 'update'])('opens the store when Health Connect is %s', async (status, { phone }) => {
    phone.answers(({ method }) => (method === 'status' ? { status } : refuse('failed')))
    expect(await allowHealth({ what: 'read' })).toBe('install')
    expect(phone.methods()).toEqual(['status', 'openSettings'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('syncDayToHealth, a day of the diary', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.beforeEach(({ phone }) => {
    phone.stored.set('app-health', '1')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes over rounded, with its water, and without what is not known', async ({ phone, dayWith }) => {
    const eaten = { energy: 1893.36, saturated_fat: 0.04, fibre: 31.25, sodium: 2210, caffeine: 95, iron: 11 }
    expect(await syncDayToHealth(dayWith('2026-10-20', eaten, 1250.5))).toBe('written')
    expect(phone.calls).toEqual([
      {
        plugin: 'Health',
        method: 'saveDay',
        options: {
          date: '2026-10-20',
          values: { energy: 1893.4, fibre: 31.3, sodium: 2210, caffeine: 95, water: 1251 },
        },
      },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes over again only when it changed', async ({ phone, dayWith }) => {
    expect(await syncDayToHealth(dayWith('2026-10-18', { protein: 88 }))).toBe('written')
    expect(await syncDayToHealth(dayWith('2026-10-18', { protein: 88 }))).toBe('skipped')
    expect(await syncDayToHealth(dayWith('2026-10-18', { protein: 88 }, 200))).toBe('written')
    expect(phone.methods()).toEqual(['saveDay', 'saveDay'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is taken back when the diary is empty again', async ({ phone, dayWith }) => {
    await syncDayToHealth(dayWith('2026-10-18', { fat: 12 }))
    expect(await syncDayToHealth(dayWith('2026-10-18', {}))).toBe('removed')
    expect(phone.calls.at(-1)).toEqual({ plugin: 'Health', method: 'removeDay', options: { date: '2026-10-18' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits when it lies ahead', async ({ phone, dayWith }) => {
    expect(await syncDayToHealth(dayWith('2026-10-21', { energy: 500 }))).toBe('skipped')
    expect(phone.calls).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is tried again after a refusal', async ({ phone, dayWith }) => {
    phone.answers(() => refuse('permission'))
    expect(await syncDayToHealth(dayWith('2026-10-19', { sugars: 40 }))).toBe('skipped')
    phone.answers(() => ({}))
    expect(await syncDayToHealth(dayWith('2026-10-19', { sugars: 40 }))).toBe('written')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays on the phone while the switch is off, and all of it goes over after the next time on', async ({
    phone,
    dayWith,
  }) => {
    await syncDayToHealth(dayWith('2026-10-19', { energy: 2100 }))
    disableHealth()
    expect(await syncDayToHealth(dayWith('2026-10-19', { energy: 2100 }))).toBe('skipped')
    phone.stored.set('app-health', '1')
    expect(await syncDayToHealth(dayWith('2026-10-19', { energy: 2100 }))).toBe('written')
  })
})
