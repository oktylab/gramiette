import { describe, expect, it } from 'vitest'
import { creatineMoves } from '@/rules/energy/creatine'

describe('creatine water', () => {
  const span = (s: Set<string>): (string | number | undefined)[] => [[...s].sort()[0], [...s].sort().at(-1), s.size]
  it('comes in the 28 days after the first dose', () =>
    expect(span(creatineMoves(['2026-03-01', '2026-03-02', '2026-03-03'], '2026-03-04'))).toEqual([
      '2026-03-01',
      '2026-03-28',
      28,
    ]))
  it('leaves in the 28 days after the last one, once a week has passed without', () => {
    const daily = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)) // to 1 March
    expect(creatineMoves(daily, '2026-03-08').has('2026-03-05')).toBe(false)
    const s = creatineMoves(daily, '2026-03-09')
    expect([s.has('2026-02-15'), s.has('2026-03-02'), s.has('2026-03-29'), s.has('2026-03-30')]).toEqual([
      false,
      true,
      true,
      false,
    ])
  })
  it('starts anew after six weeks off, not after a forgotten week', () => {
    expect(creatineMoves(['2026-01-01', '2026-03-01'], '2026-03-02').has('2026-03-20')).toBe(true)
    expect(creatineMoves(['2026-01-01', '2026-02-10'], '2026-02-11').has('2026-02-20')).toBe(false)
  })
  it('nothing taken, nothing moves', () => expect(creatineMoves([], '2026-03-01').size).toBe(0))
})
