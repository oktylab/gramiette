import { describe, expect, it as base } from 'vitest'
import { Handles } from '@/features/activity/map/way/points/Handles'

/**
 * `ground`: a map whose px are its degrees; `handles`: the dots on a line 400 px to the right and 400 down, a place every 10 px, with its corner under number 40;
 * `place()` puts them where the next picture has them
 */
const it = base
  .extend('ground', {
    project: ({ lat, lon }: { lat: number; lon: number }) => ({ x: lon, y: lat }),
    room: { top: 0, right: 1000, bottom: 1000 },
  })
  .extend('handles', () => new Handles())
  .extend('place', ({ handles, ground }) => (): void => {
    const line = Array.from({ length: 81 }, (_, id) => ({
      id,
      place: { lon: 100 + Math.min(400, 10 * id), lat: 100 + Math.max(0, 10 * id - 400) },
    }))
    handles.place({ line, isStart: true, isEnd: true, isGuess: false, kept: [] }, ground)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Handles, the dots under a finger', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('makes a dot where there was a plus', ({ handles, place }) => {
    place()
    expect(handles.take({ x: 300, y: 100 })).toBe(true)
    expect(handles.letGo()).toMatchObject({ did: 'added', dot: { id: 20 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves a dot to where it is let go', ({ handles, place }) => {
    place()
    handles.take({ x: 505, y: 95 })
    handles.pull({ lat: 60, lon: 540 })
    expect(handles.letGo()).toMatchObject({ did: 'moved', dot: { id: 40 }, to: { lat: 60, lon: 540 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows from the start that a dot can go, on the outer side of its corner', ({ handles, place }) => {
    place()
    expect(handles.take({ x: 500 + 25, y: 100 - 25 })).toBe(true)
    expect(handles.letGo()).toMatchObject({ did: 'removed', dot: { id: 40 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no cross any more after a tap beside the dots', ({ handles, place }) => {
    place()
    expect(handles.forget()).toBe(true)
    place()
    expect(handles.take({ x: 540, y: 60 })).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the map to a finger that is on none of them', ({ handles, place }) => {
    place()
    expect(handles.take({ x: 300, y: 400 })).toBe(false)
    expect(handles.letGo()).toBeNull()
  })
})
