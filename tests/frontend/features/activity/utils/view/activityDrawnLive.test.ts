import { describe, expect } from 'vitest'
import { drawnLive, tailOf } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import { ActivityEngine } from '@/frontend/utils/activity/ActivityEngine'
import { fixesUntil, noFixes } from '@/shared/calculations/activity/line/fixes'
import type { ActivityPart } from '@/frontend/schemas/activityParts'
import { type LinePlace, metresBetween } from '@/shared/calculations/activity/line/line'
import { fixesOf } from '../../../../../plugins/builders/fixes'
import { fixesOfLines } from '../../../../../plugins/builders/recording'
import { recorderLines } from '../../../../../plugins/builders/recorderLines'
import { it as base } from '../../../../../plugins/it/editing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('live', ({ readWay }) => (standsFrom: number) => {
    const fixes = fixesOf(120, (t) => ({ north: 1.4 * Math.min(t, standsFrom), speed: t < standsFrom ? 1.4 : 0 }))
    return tailOf(readWay(fixes))
  })
  .extend(
    'placesGuessed',
    () =>
      (parts: readonly ActivityPart[] = []): { place: LinePlace; doubt: number }[] =>
        parts
          .filter(({ is }) => is === 'unsure')
          .flatMap(({ places, doubts }) => places.map((place, i) => ({ place, doubt: doubts[i] ?? 0 })))
          .filter(({ doubt }) => doubt),
  )
  .extend('moments', () => {
    const from = (t: number, isAgain = false): Parameters<typeof recorderLines>[0] => ({
      t,
      north: t,
      east: 0,
      isAgain,
    })
    const fixes = fixesOfLines([
      ...recorderLines(from(5, true), 40, {}),
      ...recorderLines(from(80), 40, { acc: 60 }),
      ...recorderLines(from(160), 20, {}),
      ...recorderLines(from(220, true), 30, { acc: 60 }),
      ...recorderLines(from(290, true), 30, {}),
    ])
    const engine = new ActivityEngine()
    const since = (now: number): number => [280, 200].find((start) => now >= start) ?? 0
    return Array.from({ length: 330 }, (_, now) => {
      const until = fixesUntil(fixes, now)
      const heard = now < (fixes.t[0] ?? 0) ? noFixes() : until
      const { path, motion, acc } = engine.at(heard, { now, goesSince: since(now), clock: now })
      return { now, motion, path, ...drawnLive(path, { motion, acc }) }
    })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the line behind somebody who walks', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends in a tail that may still move, without a gap before it, and in the dot of who stands', ({ live }) => {
    const { way, tail } = live(120)
    expect(tail.at(-1)?.t).toBe(119)
    expect(tail[0]?.t, 'the last seventeen seconds').toBeLessThanOrEqual(102)
    expect(way.parts.at(-1)?.places.at(-1)?.lat).toBeCloseTo(tail[0]?.lat ?? 0, 6)
    const stands = live(60)
    expect(stands.way.parts.at(-1)?.is).toBe('stop')
    expect(stands.tail.at(-1)).toMatchObject({ t: 119, lat: stands.way.parts.at(-1)?.places.at(-1)?.lat })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the dot of a recording', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no guessed part of the way around it, which comes once somebody is far enough from it', ({
    moments,
    placesGuessed,
  }) => {
    const guessed = moments.map(({ now, path, way }) => {
      const places = [path.way, way].map((one) => placesGuessed(one?.parts))
      const [all = [], drawn = []] = places
      const isOver = drawn.some(({ place, doubt }) => path.here && metresBetween(place, path.here) <= doubt)
      return { now, all: all.length, drawn: drawn.length, isOver }
    })
    expect(guessed.filter(({ isOver }) => isOver)).toEqual([])
    const near = guessed.find(({ now }) => now === 119)
    expect(near?.drawn, 'forty metres of guesses, each 60 m off').toBe(0)
    expect(near?.all).toBeGreaterThan(5)
    const behind = guessed.at(-1)
    expect(behind?.drawn, 'later all of it is there').toBe(behind?.all)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is found in every second the card has found somebody, and in no other', ({ moments }) => {
    expect(new Set(moments.map(({ motion }) => motion))).toEqual(
      new Set(['finding', 'still', 'foot', 'lost', 'unsure']),
    )
    const apart = moments.filter(({ motion, unsure }) => {
      const isFound = motion !== 'finding' && motion !== 'lost'
      return !unsure || (unsure.acc !== null) !== isFound || unsure.isSettling !== (motion === 'unsure')
    })
    expect(apart).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the old end of the way while nobody was heard since it goes on', ({ moments }) => {
    const waits = moments.filter(({ motion }) => motion === 'finding')
    expect(waits.map(({ now }) => now)).toEqual(expect.arrayContaining([0, 5, 200, 205, 280, 285]))
    for (const { now, unsure } of waits)
      expect.soft(unsure, `second ${now}`).toEqual({ acc: null, isSettling: false, place: null, tail: [] })
  })
})
