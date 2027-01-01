import type { Fixes } from './sampleFixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sampleRecording({ t, lat, lon, h, acc }: Fixes, start: Date): string[] {
  const at = (seconds: number): number => start.getTime() + Math.round(seconds * 1000)
  const clock = (is: string, millis: number): string =>
    JSON.stringify({
      clock: { is, currentTimeMillis: millis, elapsedRealtimeNanos: millis * 1e6, boot_count: 1 },
    })
  const places = t.map((seconds, i) => {
    const time = at(seconds)
    const where = { latitude: lat[i], longitude: lon[i], mslAltitudeMeters: h[i], accuracy: acc[i] }
    return JSON.stringify({ gps: { provider: 'gps', time, elapsedRealtimeNanos: time * 1e6, ...where } })
  })
  return [clock('start', start.getTime()), ...places, clock('finish', at(t.at(-1) ?? 0))]
}
