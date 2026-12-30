import { describe, expect, it } from 'vitest'
import { KnownTowns } from '@/features/activity/map/area/onMap/KnownTowns'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the towns that were read on the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep their pin while the map does not write their name', () => {
    const towns = new KnownTowns()
    const lisbon = { lat: 38.7139, lon: -9.1395, name: 'Lisboa', rank: 1 }
    const almada = { lat: 38.679, lon: -9.1569, name: 'Almada', rank: 105 }
    towns.see([almada, lisbon], { zoom: 10, edges: [-9.5, 38.5, -8.8, 38.9] })
    expect(towns.toPin(() => false)).toEqual([lisbon, almada])
    towns.see([], { zoom: 10.2, edges: [-9.4, 38.5, -8.8, 38.8] })
    expect(towns.toPin(() => false)).toEqual([])
    expect(towns.toPin(({ name }) => name === 'Almada')).toEqual([almada])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay in their place when another zoom draws them a little beside it', () => {
    const towns = new KnownTowns()
    const lisbon = { lat: 38.7139, lon: -9.1395, name: 'Lisboa', rank: 1 }
    const beside = { ...lisbon, lat: 38.7142 }
    towns.see([lisbon], { zoom: 10, edges: [-9.5, 38.5, -8.8, 38.9] })
    towns.see([beside], { zoom: 11, edges: [-9.4, 38.6, -9, 38.8] })
    expect(towns.toPin(() => false)).toEqual([lisbon])
    expect(towns.asKnown(beside)).toEqual(lisbon)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    { name: 'far away', zoom: 10, edges: [2, 48.6, 2.6, 49] as const },
    { name: 'from much farther out', zoom: 8, edges: [-11, 37, -7, 40] as const },
  ])('are forgotten $name', ({ zoom, edges }) => {
    const towns = new KnownTowns()
    towns.see([{ lat: 38.7139, lon: -9.1395, name: 'Lisboa', rank: 1 }], { zoom: 10, edges: [-9.5, 38.5, -8.8, 38.9] })
    towns.see([], { zoom, edges })
    expect(towns.toPin(() => true)).toEqual([])
  })
})
