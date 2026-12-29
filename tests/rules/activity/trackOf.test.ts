import { describe, expect, it } from 'vitest'
import { measureTrack } from '@/rules/activity/measureTrack'
import { trackOf } from '@/rules/activity/trackOf'
import { fixesOf, noise } from '../../builders/fixes'

// 111,195 m are one degree to the north on a ball with the earth's mean radius: 6,371,009 m × 2π ÷ 360
const DEGREE = 111_195

describe('trackOf', () => {
  it('measures a straight way to the north', () => {
    // 1.4 m a second for 1,000 seconds
    const track = trackOf(
      fixesOf(1001, (t) => ({ north: 1.4 * t })),
      'walk',
    )
    const { metres, seconds, climb } = measureTrack(track)
    // a few metres at both ends are evened out
    expect(metres).toBeGreaterThan(1393)
    expect(metres).toBeLessThanOrEqual(1401)
    expect(seconds).toBeGreaterThan(990)
    expect(climb).toBe(0)
    expect(((track.lat.at(-1) ?? 0) - (track.lat[0] ?? 0)) * DEGREE).toBeCloseTo(metres, 0)
  })

  it.each([
    ['walk', 1.4],
    ['run', 3],
    ['cycle', 7],
  ] as const)('measures a %s through a town within 3 %%, with places off by 5 m', (kind, speed) => {
    const wander = noise(5)
    // 120 m to the north, 120 m to the east, and so on
    const way = (metres: number): { north: number; east: number } => {
      const [leg, rest] = [Math.floor(metres / 120), metres % 120]
      const turns = Math.floor(leg / 2) * 120
      return leg % 2 ? { north: turns + 120, east: turns + rest } : { north: turns + rest, east: turns }
    }
    const fixes = fixesOf(2400, (t) => {
      const { north, east } = way(speed * t)
      const off = wander()
      return { north: north + off.north, east: east + off.east }
    })
    const share = measureTrack(trackOf(fixes, kind)).metres / (speed * 2399)
    expect(share).toBeGreaterThan(0.97)
    expect(share).toBeLessThan(1.03)
  })

  it('does not count standing still, neither as a way nor as time', () => {
    const wander = noise(3)
    // 300 seconds of walking, 600 of standing, 300 of walking
    const fixes = fixesOf(1201, (t) => {
      const north = 1.4 * (Math.min(t, 300) + Math.max(0, t - 900))
      const off = wander()
      return { north: north + off.north, east: off.east }
    })
    const { metres, seconds } = measureTrack(trackOf(fixes, 'walk'))
    expect(metres).toBeGreaterThan(820)
    expect(metres).toBeLessThan(890)
    expect(seconds).toBeGreaterThan(590)
    expect(seconds).toBeLessThan(720)
  })

  it('leaves out a jump of the signal', () => {
    const fixes = fixesOf(300, (t) => ({ north: 1.4 * t, east: t === 150 ? 900 : 0 }))
    expect(measureTrack(trackOf(fixes, 'walk')).metres).toBeLessThan(425)
  })

  it('begins a new piece when the places stay where they jumped to', () => {
    const fixes = fixesOf(300, (t) => ({ north: 1.4 * t, east: t >= 150 ? 900 : 0 }))
    const track = trackOf(fixes, 'walk')
    expect(track.after).toHaveLength(1)
    expect(measureTrack(track).metres).toBeLessThan(425)
  })

  it('leaves out places that may be far off', () => {
    const fixes = fixesOf(300, (t) => ({ north: 1.4 * t, acc: t < 100 ? 31 : 30 }))
    const { t } = trackOf(fixes, 'walk')
    expect(t[0]).toBe(100)
  })

  it('counts nothing between a break and the place after it', () => {
    const fixes = fixesOf(400, (t) => ({ north: t < 200 ? t : t + 500 }))
    const track = trackOf({ ...fixes, after: [200] }, 'walk')
    // twice 199 m
    expect(measureTrack(track).metres).toBeGreaterThan(375)
    expect(measureTrack(track).metres).toBeLessThan(399)
    expect(track.after).toHaveLength(1)
  })

  it('counts the way and the time where the signal was lost for a minute', () => {
    const all = fixesOf(400, (t) => ({ north: 1.4 * t }))
    const lost = <V>(list: V[]): V[] => list.filter((_, i) => i < 150 || i > 210)
    const fixes = {
      ...all,
      t: lost(all.t),
      lat: lost(all.lat),
      lon: lost(all.lon),
      h: lost(all.h),
      acc: lost(all.acc),
      air: lost(all.air),
    }
    const { metres, seconds } = measureTrack(trackOf(fixes, 'walk'))
    expect(metres).toBeGreaterThan(545)
    expect(seconds).toBeGreaterThan(388)
  })

  it('takes the height from the air when the phone measures it, and the level from the satellites', () => {
    // near the sea 1 hPa is about 8.3 m: 1010 to 1000 hPa are 83 m
    const fixes = fixesOf(500, (t) => ({ north: 1.4 * t, h: 300 + (t % 7) * 4, air: 1010 - t / 50 }))
    const track = trackOf(fixes, 'walk')
    expect(track.air).toBe(true)
    const { climb } = measureTrack(track)
    expect(climb).toBeGreaterThan(78)
    expect(climb).toBeLessThan(86)
  })

  it('knows no climb without a height', () => {
    const track = trackOf(
      fixesOf(200, (t) => ({ north: t * 2, h: null })),
      'run',
    )
    expect(measureTrack(track).climb).toBeNull()
  })

  it('makes an empty line out of nothing', () => {
    const track = trackOf(
      fixesOf(0, () => ({ north: 0 })),
      'walk',
    )
    expect(measureTrack(track)).toEqual({ metres: 0, seconds: 0, climb: null, bySlope: [] })
  })
})
