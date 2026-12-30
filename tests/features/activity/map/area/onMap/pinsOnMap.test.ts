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
      middle: null,
      has: (place) => place === lisbon,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
      isSeen: () => true,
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
      middle: null,
      has: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
      isSeen: () => true,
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
      middle: null,
      has: () => false,
      at: ({ lat, lon }) => ({ x: lon * 20, y: -lat * 20 }),
      isSeen: () => true,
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
      middle: null,
      has: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
      isSeen: () => true,
    })
    expect(pins.map(({ id }) => id)).toEqual(['1941-1567-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stand in the middle when there is nothing but fog', () => {
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [],
      middle: { lat: 39.42, lon: -8.33 },
      has: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
      isSeen: () => true,
    })
    expect(pins.map(({ id }) => id)).toEqual(['1951-1557-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stand in the middle too when no other can be seen', () => {
    const porto = { lat: 41.1496, lon: -8.611 }
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [porto],
      middle: { lat: 39.42, lon: -8.33 },
      has: () => false,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
      isSeen: () => false,
    })
    expect(pins.map(({ id }) => id)).toEqual(['1948-1531-4', '1951-1557-4'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are none where all of it is on the phone', () => {
    const pins = pinsOnMap({
      begun: [],
      meant: [],
      towns: [],
      middle: { lat: 39.42, lon: -8.33 },
      has: () => true,
      at: ({ lat, lon }) => ({ x: lon * 1000, y: -lat * 1000 }),
      isSeen: () => true,
    })
    expect(pins).toEqual([])
  })
})
