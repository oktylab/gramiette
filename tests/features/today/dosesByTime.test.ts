import { describe, expect, it } from 'vitest'
import { intakeOf } from '@/features/today/dosesByTime'

const planned = (time: string): Parameters<typeof intakeOf>[0] => ({
  time,
  item: { supplementId: 'd3', today: { doses: [{ time: '08:00' }, { time: '20:00' }] } },
})
type Took = Record<'id' | 'supplementId', string> & { scheduledTime: string | null }
const took = (id: string, supplementId: string, scheduledTime: string | null): Took => ({
  id,
  supplementId,
  scheduledTime,
})

describe('the intake behind a tick', () => {
  it('is the one that fills the dose, with its time or without', () => {
    const day = [took('zinc', 'zinc', '08:00'), took('late', 'd3', '20:00'), took('any', 'd3', null)]
    expect(intakeOf(planned('08:00'), day)?.id).toBe('any')
    expect(intakeOf(planned('20:00'), day)?.id).toBe('late')
    expect(intakeOf(planned('08:00'), [took('zinc', 'zinc', '08:00')])).toBeUndefined()
  })
})
