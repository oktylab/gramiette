import { describe, expect, it } from 'vitest'
import { addressOf, canTurnOn, turned, viewFrom } from '@/features/progress/calendar/calendarView'

const TODAY = '2026-10-12'
const at = (address: string): ReturnType<typeof viewFrom> => viewFrom(new URLSearchParams(address), TODAY)

describe('what the calendar shows', () => {
  it('is the month of today without an address, or with a day that is none', () => {
    const month = { kind: 'month', at: TODAY, from: '2026-10-01', to: '2026-10-31', picked: null }
    expect(at('')).toEqual(month)
    expect(at('d=soon&view=week')).toEqual(month)
  })

  it('is the whole year of the day', () => {
    expect(at('view=year&d=2025-03-04')).toMatchObject({ kind: 'year', from: '2025-01-01', to: '2025-12-31' })
  })

  it('has a day open only inside the month', () => {
    expect(at('d=2026-02-10&sel=2026-02-28').picked).toBe('2026-02-28')
    expect(at('d=2026-02-10&sel=2026-03-01').picked).toBeNull()
    expect(at('view=year&d=2026-02-10&sel=2026-02-28').picked).toBeNull()
  })

  it('comes back from its own address', () => {
    expect(viewFrom(new URL(addressOf('month', '2026-02-10', '2026-02-28'), 'https://a').searchParams, TODAY)).toEqual(
      at('d=2026-02-10&sel=2026-02-28'),
    )
  })
})

describe('turning a page', () => {
  it('goes to the next month or year', () => {
    expect(turned(at('d=2026-12-31'), 1)).toBe('2027-01-01')
    expect(turned(at('view=year'), -1)).toBe('2025-01-01')
  })

  it('stops where no food can be logged yet', () => {
    expect(canTurnOn(at('d=2026-09-01'), TODAY)).toBe(true)
    expect(canTurnOn(at('d=2027-12-01'), TODAY)).toBe(false)
  })
})
