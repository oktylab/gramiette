import { describe, expect } from 'vitest'
import { activities } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import { it as base } from './migrate.it'

/**
 * `older`: 2.0.0, with the same line of 1,000 m at 2 m/s four times: a walk, a run, what somebody said was a ride, and one
 * that goes on
 */
const it = base.extend(
  'older',
  { scope: 'file' },
  {
    steps: 14,
    holds: `
      insert into activities (user_id, date, kind, started_at, finished_at, seconds, distance_m, climb_m, outline, by_slope,
        corrections, track)
        select p.id, '2026-12-20', kind, at::timestamptz, '2026-12-20T18:00Z', 500, 1000, 0, '[[0.5, 1], [0.5, 0]]', '[1000]',
          '[{"from": 3, "to": 5, "is": "stop"}]', (select jsonb_build_object('v', 1, 'air', true, 'after', '[]'::jsonb,
            't', jsonb_agg(s), 'h', jsonb_agg(100), 'lon', jsonb_agg(0), 'lat', jsonb_agg(s * 2 / 111194.9))
            from generate_series(0, 500, 5) s)
        from profiles p, (values ('walk', '2026-12-20T08:00Z'), ('run', '2026-12-20T09:00Z'), ('cycle', '2026-12-20T10:00Z'))
          as three(kind, at);
      insert into activities (user_id, date, started_at, going_since)
        select id, '2026-12-21', '2026-12-21T08:00Z', '2026-12-21T08:00Z' from profiles;`,
  },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the activities of 2.0.0', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are on foot or by bike, and stay what they were in everything else', async ({ app }) => {
    const { items } = await app.ask(activities.list, { query: { from: '2026-12-20', to: '2026-12-20' } })
    const same = { seconds: 500, distanceM: 1000, climbM: 0 }
    expect(items).toMatchObject([
      { ...same, kind: 'bike', startedAt: '2026-12-20T10:00:00.000Z' },
      { ...same, kind: 'foot', startedAt: '2026-12-20T09:00:00.000Z' },
      { ...same, kind: 'foot', startedAt: '2026-12-20T08:00:00.000Z' },
    ])
    const { item } = await app.ask(activities.get, { params: { id: items[0]?.id ?? '' } })
    expect(item.corrections).toEqual([{ from: 3, to: 5, is: 'stop' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are counted by the speed of their line', async ({ app }) => {
    await app.ask(readings.save, { body: { date: '2026-12-20', kind: 'weight', value: 80 } })
    const { items } = await app.ask(activities.list, { query: { from: '2026-12-20', to: '2026-12-20' } })
    // on foot 1.44 + 1.94 x 2 ^ 0.43 + 0.24 x 16 = 7.894 W, less 1.162, x 80 kg x 500 s / 4184 = 64.4
    // by bike 3 / 15 kcal for each kg and km x 80 = 16
    expect(items.map(({ kcal }) => kcal)).toEqual([16, 64, 64])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave the one that goes on as it is', async ({ app }) => {
    expect((await app.ask(activities.going, {})).item).toMatchObject({ date: '2026-12-21', seconds: 0 })
  })
})
