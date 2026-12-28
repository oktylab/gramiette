import { describe, expect, it } from 'vitest'
import { firstOfTheMorning, type TimedReading } from '@/rules/body/morningReading'

const at = (time: string, value: number): TimedReading => ({ at: time, value, app: 'Scale' })

const daysAndValues = (readings: TimedReading[], dayStartHour = 0): [string, number][] =>
  [...firstOfTheMorning(readings, dayStartHour)].map(([date, { value }]) => [date, value])

describe('firstOfTheMorning', () => {
  it('takes the first of the morning, whatever order they come in', () => {
    const readings = [
      at('2026-11-02T21:00', 82),
      at('2026-11-02T07:10', 80),
      at('2026-11-02T07:05', 80.4),
      at('2026-11-02T12:30', 81),
    ]
    expect(daysAndValues(readings)).toEqual([['2026-11-02', 80.4]])
  })

  it('takes the first of the day when there is none in the morning', () => {
    const readings = [at('2026-11-02T22:00', 82), at('2026-11-02T18:00', 81)]
    expect(daysAndValues(readings)).toEqual([['2026-11-02', 81]])
  })

  it('counts the morning from 4 up to 12', () => {
    expect(daysAndValues([at('2026-11-02T03:59', 82), at('2026-11-02T04:00', 80)])).toEqual([
      ['2026-11-01', 82],
      ['2026-11-02', 80],
    ])
    expect(daysAndValues([at('2026-11-02T11:59', 81)])).toEqual([['2026-11-02', 81]])
  })

  it('counts the night to the day before, where it never beats a morning', () => {
    const readings = [at('2026-11-02T07:00', 80), at('2026-11-03T00:40', 82), at('2026-11-03T07:00', 80.1)]
    expect(daysAndValues(readings)).toEqual([
      ['2026-11-02', 80],
      ['2026-11-03', 80.1],
    ])
  })

  it('counts to the day before whatever is earlier than the hour at which the person starts a day', () => {
    expect(daysAndValues([at('2026-11-03T05:30', 80)], 6)).toEqual([['2026-11-02', 80]])
  })

  it('says nothing without readings', () => {
    expect(daysAndValues([])).toEqual([])
  })
})
