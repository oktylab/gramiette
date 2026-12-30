import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { updatedPhone } from '../plugins/olderPhone'

/** `targetsAfter(rows)`: what stands from today on once a phone with these targets is updated, days counted from today */
const it = base.extend('targetsAfter', ({}, { onCleanup }) => async (rows: string) => {
  const phone = await updatedPhone(`insert into nutrition_targets (user_id, effective_from, source, targets)
    select id, current_date + day, source, jsonb_build_object('energy', kcal)
    from profiles, (values ${rows}) as said (day, source, kcal)`)
  onCleanup(() => phone.close())
  const { rows: found } = await phone.query(`select date - current_date as day, source, targets->'energy' as kcal
    from plan_days where date >= current_date and targets is not null order by date`)
  return z.array(z.object({ day: z.number(), source: z.string(), kcal: z.number() })).parse(found)
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a phone with a pause, which the app no longer has', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its targets of before again today, and nothing that comes back later', async ({ targetsAfter }) => {
    expect(await targetsAfter(`(-2, 'break', 3070), (5, 'checkin', 2500)`)).toEqual([
      { day: 0, source: 'checkin', kcal: 2500 },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has them too when the pause began today', async ({ targetsAfter }) => {
    expect(await targetsAfter(`(0, 'break', 3070), (7, 'manual', 2400)`)).toEqual([
      { day: 0, source: 'manual', kcal: 2400 },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is left alone once the pause is over', async ({ targetsAfter }) => {
    expect(await targetsAfter(`(-9, 'break', 3070), (-2, 'manual', 2400)`)).toEqual([])
  })
})
