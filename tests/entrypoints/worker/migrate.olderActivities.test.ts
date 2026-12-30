import { describe, expect } from 'vitest'
import { activities } from '@/contracts/activities'
import { it as base } from './migrate.it'

/** `older`: 1.1.1, with a hike of 700 m at 1.4 m/s and an hour of gym; `days`: those of the two */
const it = base.extend('days', { from: '2026-12-20', to: '2026-12-21' }).extend(
  'older',
  { scope: 'file' },
  {
    steps: 10,
    holds: `
      insert into activities (user_id, date, kind, started_at, finished_at, seconds, distance_m, climb_m, detail, track)
        select id, '2026-12-20', 'hike', '2026-12-20T08:00Z', '2026-12-20T08:09Z', 500, 700, 12, '{"v": 1, "way": "route"}',
          (select jsonb_build_object('v', 1, 'air', false, 'after', '[]'::jsonb, 't', jsonb_agg(s), 'h', jsonb_agg(100),
            'lon', jsonb_agg(0), 'lat', jsonb_agg(s * 1.4 / 111195)) from generate_series(0, 500, 5) s) from profiles;
      insert into activities (user_id, date, kind, started_at, finished_at, seconds, detail)
        select id, '2026-12-21', 'gym', '2026-12-21T08:00Z', '2026-12-21T09:00Z', 3600,
          '{"v": 1, "way": "gym", "exercises": []}' from profiles;`,
  },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the activities of 1.1', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep their way, with the kind its speed tells', async ({ app, days }) => {
    const { items } = await app.ask(activities.list, { query: days })
    expect(items).toMatchObject([{ date: '2026-12-20', kind: 'foot', seconds: 500, distanceM: 700, climbM: 12 }])
    expect(items[0]?.outline.at(0)).toEqual([0.5, 1])
    expect(items[0]?.outline.at(-1)).toEqual([0.5, 0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay in the database where they had no way', async ({ phone }) => {
    const { rows } = await phone.query('select kind, seconds from older_activities')
    expect(rows).toEqual([{ kind: 'gym', seconds: 3600 }])
  })
})
