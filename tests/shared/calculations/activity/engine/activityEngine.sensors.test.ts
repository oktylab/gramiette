import { describe, expect, it as base } from 'vitest'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { activityEngine } from '@/shared/calculations/activity/engine/activityEngine'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { clockLine, compassLine, fixesOfLines, placeLine, pressureLine } from '../../../../plugins/builders/recording'
import { degrees, wandering } from '../../../../plugins/builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('round', () => (t: number) => {
    const [side, along] = [Math.floor((1.4 * t) / 150) % 4, (1.4 * t) % 150]
    const at = [
      [along, 0],
      [150, along],
      [150 - along, 150],
      [0, 150 - along],
    ][side]
    return { north: at?.[0] ?? 0, east: at?.[1] ?? 0, heading: side * 90 }
  })
  .extend('walked', ({ round }) => (offAt: (t: number) => number, headingAt: ((t: number) => number) | null) => {
    const wander = wandering(1)
    const lines = Array.from({ length: 900 }, (_, t) => {
      const [{ north, east }, by, off] = [round(t), wander(), offAt(t)]
      const felt = headingAt ? [0.2, 0.4, 0.6, 0.8].map((later) => compassLine(t + later, headingAt(t + later))) : []
      const at = { lat: degrees(north + off * by.north), lon: degrees(east + off * by.east) }
      return [placeLine({ t, ...at, acc: off * 1.5, speed: 1.4 }), ...felt]
    })
    return fixesOfLines([clockLine('start', 0), ...lines.flat()])
  })
  .extend('offBy', ({ round }) => (fixes: Fixes) => {
    const { track } = activityEngine(fixes)
    const off = (track?.t ?? []).map((t, i) => {
      const { north, east } = round(t)
      return Math.hypot((track?.lat[i] ?? 0) - degrees(north), (track?.lon[i] ?? 0) - degrees(east)) / degrees(1)
    })
    return off.reduce((sum, metres) => sum + metres, 0) / off.length
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the compass', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings a line nearer where the satellites get rough, whichever way the phone is held', ({
    walked,
    offBy,
    round,
  }) => {
    const offAt = (t: number): number => (t % 300 < 120 ? 3 : 40)
    const alone = offBy(walked(offAt, null))
    for (const held of [0, 130, 270]) {
      const pointed = offBy(walked(offAt, (t) => round(t).heading + held))
      expect.soft(pointed, `held ${held} degrees off`).toBeLessThan(0.95 * alone)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves nothing where the way is known without it, or was never known, or the phone is turned round', ({
    walked,
    offBy,
    round,
  }) => {
    const turned = (t: number): number => round(t).heading + (t > 400 && t < 600 ? 180 : 0)
    expect(Math.abs(offBy(walked(() => 3, turned)) - offBy(walked(() => 3, null)))).toBeLessThan(0.3)
    expect(offBy(walked(() => 40, turned))).toBe(offBy(walked(() => 40, null)))
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the pressure of the air', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is heard at its own moments, also between two places and where a place says no height', () => {
    const hPa = (t: number): number => 1000 - 0.0122 * Math.min(200, Math.max(0, t - 100))
    const lines = Array.from({ length: 400 }, (_, t) => [
      placeLine({ t, lat: degrees(1.4 * t), lon: 0, acc: 5, speed: 1.4 }),
      ...[0.1, 0.3, 0.5, 0.7, 0.9].map((later) => pressureLine(t + later, hPa(t + later))),
    ])
    const fixes = fixesOfLines([clockLine('start', 0), ...lines.flat()])
    const { track } = activityEngine(fixes)
    expect(track?.air).toBe(true)
    expect(track && measureTrack(track).climb).toBeGreaterThan(18)
    expect(track && measureTrack(track).climb).toBeLessThan(23)
  })
})
