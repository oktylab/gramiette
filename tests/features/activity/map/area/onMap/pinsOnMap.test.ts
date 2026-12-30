import { describe, expect, it } from 'vitest'
import { pinsOnMap } from '@/features/activity/map/area/onMap/pinsOnMap'
import { areaAround } from '@/page/map/offline/area'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the pins on the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stand on the towns that are not on the phone', () => {
    const [lisbon, porto] = [
      { lat: 38.7139, lon: -9.1395 },
      { lat: 41.1496, lon: -8.611 },
    ]
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [lisbon, porto],
      has: (place) => place === lisbon,
      hasPin: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
    })
    expect(pins.map(({ id }) => id)).toEqual(['1948-1531-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave out a town that comes with another one', () => {
    const [lisbon, almada] = [
      { lat: 38.7139, lon: -9.1395 },
      { lat: 38.679, lon: -9.1569 },
    ]
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [lisbon, almada],
      has: () => false,
      hasPin: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
    })
    expect(pins.map(({ id }) => id)).toEqual(['1942-1568-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave out a town whose pin a finger could take for another', () => {
    const [lisbon, porto] = [
      { lat: 38.7139, lon: -9.1395 },
      { lat: 41.1496, lon: -8.611 },
    ]
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [lisbon, porto],
      has: () => false,
      hasPin: () => false,
      at: ({ lat, lon }) => ({ x: lon * 20, y: -lat * 20 }),
    })
    expect(pins.map(({ id }) => id)).toEqual(['1942-1568-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stand on what somebody means, before any town', () => {
    const [touched, lisbon] = [areaAround({ lat: 38.75, lon: -9.2 }), { lat: 38.7139, lon: -9.1395 }]
    const pins = pinsOnMap({
      begun: [],
      meant: [touched],
      towns: [lisbon],
      has: () => false,
      hasPin: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
    })
    expect(pins.map(({ id }) => id)).toEqual(['1941-1567-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay where they are when a new one would have no room there', () => {
    const [lisbon, setubal, cascais] = [
      { lat: 38.7139, lon: -9.1395 },
      { lat: 38.5244, lon: -8.8882 },
      { lat: 38.6979, lon: -9.4215 },
    ]
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [lisbon, setubal, cascais],
      has: () => false,
      hasPin: (place) => place === setubal,
      at: ({ lat, lon }) => ({ x: lon * 500, y: -lat * 500 }),
    })
    expect(pins.map(({ lat }) => lat)).toEqual([lisbon.lat, setubal.lat])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are none where all of it is on the phone', () => {
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [{ lat: 39.42, lon: -8.33 }],
      has: () => true,
      hasPin: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
    })
    expect(pins).toEqual([])
  })
})
