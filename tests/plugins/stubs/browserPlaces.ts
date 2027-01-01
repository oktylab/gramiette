import { vi } from 'vitest'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedPlaces {
  isAllowed: boolean
  watched: number
  hears: (place: LinePlace & { at: number; acc?: number; speed?: number | null }) => void
  fails: (code: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubBrowserPlaces(): StubbedPlaces {
  const heard = new Map<number, [PositionCallback, PositionErrorCallback]>()
  let next = 1
  const errorOf = (code: number): GeolocationPositionError => ({
    code,
    message: '',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  })
  const positionAt = ({
    lat,
    lon,
    at,
    acc = 5,
    speed = 1.4,
  }: Parameters<StubbedPlaces['hears']>[0]): GeolocationPosition => {
    const coords = {
      latitude: lat,
      longitude: lon,
      accuracy: acc,
      altitude: 100,
      altitudeAccuracy: 5,
      heading: null,
      speed,
    }
    return { timestamp: at, coords: { ...coords, toJSON: () => coords }, toJSON: () => coords }
  }
  const stubbed: StubbedPlaces = {
    isAllowed: true,
    get watched() {
      return heard.size
    },
    hears: (place) => heard.forEach(([hear]) => hear(positionAt(place))),
    fails: (code) => heard.forEach(([, fail]) => fail(errorOf(code))),
  }
  const { geolocation } = navigator
  vi.spyOn(geolocation, 'getCurrentPosition').mockImplementation((hear, fail) =>
    stubbed.isAllowed ? hear(positionAt({ lat: 0, lon: 0, at: 0 })) : fail?.(errorOf(1)),
  )
  vi.spyOn(geolocation, 'watchPosition').mockImplementation((hear, fail) => {
    heard.set(next, [hear, fail ?? (() => undefined)])
    return next++
  })
  vi.spyOn(geolocation, 'clearWatch').mockImplementation((id) => void heard.delete(id))
  Object.defineProperty(navigator, 'permissions', {
    value: { query: async () => ({ state: stubbed.isAllowed ? 'granted' : 'denied' }) },
    configurable: true,
  })
  return stubbed
}
