import { describe, expect, it } from 'vitest'
import { activityRun } from '@/frontend/features/activity/services/activityRun'
import { fixesOfLine } from '@/shared/calculations/activity/line/fixes'
import { fixesOf } from '../../../../plugins/builders/fixes'
import { trackOfPlaces } from '../../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityRun', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes evenly along a line of another app whose places are far apart', () => {
    const track = trackOfPlaces({ places: 10, took: () => 30 })
    const run = activityRun({ track, fixes: fixesOfLine(track) })
    const [before, after] = [run?.live.at(45), run?.live.at(46)]
    expect(before?.motion).toBe('foot')
    expect(after?.here.place?.lat).toBeGreaterThan(before?.here.place?.lat ?? Infinity)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('points along the way where the phone did not keep where it pointed, and else where that was', () => {
    const fixes = fixesOf(60, (second) => ({ north: 0, east: 1.4 * second }))
    const track = trackOfPlaces({ places: 2 })
    expect(activityRun({ track, fixes })?.live.at(30).here.heading).toBe(90)
    const pointed = { ...fixes, heading: fixes.t.map(() => 200) }
    expect(activityRun({ track, fixes: pointed })?.live.at(30).here.heading).toBe(200)
  })
})
