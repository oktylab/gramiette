import type { ActivityLine } from '@/contracts/activities'

const WALK: ActivityLine = {
  id: '00000000-0000-4000-8000-000000000001',
  kind: 'walk',
  name: null,
  date: '2026-12-28',
  startedAt: '2026-12-28T17:00:00.000Z',
  finishedAt: '2026-12-28T17:40:00.000Z',
  seconds: 2400,
  goingSince: null,
  distanceM: 3000,
  climbM: null,
  detail: { way: 'route', v: 1, outline: [], bySlope: [] },
  kcal: 120,
}

export const lineOf = (part: Partial<ActivityLine>): ActivityLine => ({ ...WALK, ...part })

// Others of the same kind, one a day before the last.
export const linesBefore = (...metres: number[]): ActivityLine[] =>
  metres.map((distanceM, i) =>
    lineOf({
      id: `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`,
      date: `2026-12-${27 - i}`,
      distanceM,
    }),
  )
