import { describe, expect, it } from 'vitest'
import { activityParts } from '@/frontend/features/activity/utils/parts/activityParts'
import { activityWay } from '@/shared/calculations/activity/way/way'
import { fixesOf } from '../../../../../plugins/builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityParts, what the way was from its first second to its last', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells a stop of two minutes from the way before and after it', () => {
    const fixes = fixesOf(500, (t) => ({ north: 1.4 * (Math.min(t, 200) + Math.max(0, t - 320)) }))
    const parts = activityParts(fixes, activityWay(fixes))
    expect(parts.map(({ is }) => is)).toEqual(['gone', 'stop', 'gone'])
    const took = (parts[1]?.ended ?? 0) - (parts[1]?.began ?? 0)
    expect(Math.abs(took - 120)).toBeLessThan(15)
    expect(parts.map(({ began }) => began).slice(1)).toEqual(parts.map(({ ended }) => ended).slice(0, -1))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the places the phone was not sure of, and how far off they may be', () => {
    const fixes = fixesOf(400, (t) => ({ north: 1.4 * t, acc: t > 150 && t < 220 ? 45 : 5 }))
    const unsure = activityParts(fixes, activityWay(fixes)).find(({ is }) => is === 'unsure')
    expect(unsure).toMatchObject({ doubtM: 45 })
    expect(unsure?.places.length).toBeGreaterThan(60)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says of a stretch what the person said', () => {
    const fixes = fixesOf(300, (t) => ({ north: 1.4 * t }))
    const corrections = [{ is: 'break' as const, from: 100, to: 150 }]
    const parts = activityParts(fixes, activityWay(fixes, corrections), corrections)
    expect(parts.map(({ is, isSaid }) => [is, isSaid])).toEqual([
      ['gone', false],
      ['break', true],
      ['gone', false],
    ])
  })
})
