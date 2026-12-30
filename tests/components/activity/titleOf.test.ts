import { describe, expect, it } from 'vitest'
import { titleOf } from '@/components/activity/titleOf'
import { translator } from '@/i18n'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('titleOf, what people call an activity', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['5 km/h', 'foot', 5000, 3600, 'Morning walk', 'Marche du matin'],
    ['7.1 km/h, just slower than people run', 'foot', 7100, 3600, 'Morning walk', 'Marche du matin'],
    ['7.2 km/h', 'foot', 7200, 3600, 'Morning run', 'Course du matin'],
    ['a slow bike', 'bike', 5000, 3600, 'Morning ride', 'Sortie à vélo du matin'],
  ] as const)('goes by the pace: %s', ([, kind, distanceM, seconds, english, french]) => {
    // no zone: 8 o'clock wherever the test runs
    const gone = { kind, distanceM, seconds, startedAt: '2026-11-02T08:00:00' }
    expect([titleOf(gone, translator('en')), titleOf(gone, translator('fr'))]).toEqual([english, french])
  })
})
