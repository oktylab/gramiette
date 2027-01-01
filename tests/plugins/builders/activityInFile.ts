////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const START = Date.parse('2026-03-10T09:00:00.000Z')

const nanos = (second: number): number => second * 1e9

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const place = (second: number, more: object): object => ({
  provider: 'gps',
  time: START + second * 1000,
  elapsedRealtimeNanos: nanos(second),
  latitude: 38.7,
  longitude: -9.1,
  ...more,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const said = (second: number, message: string): object => ({ message, timestamp: START + second * 1000 })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activityInFile = {
  id: '11111111-1111-4111-8111-111111111111',
  startedAt: new Date(START).toISOString(),
  finishedAt: new Date(START + 60_000).toISOString(),
  seconds: 60,
  fromApp: null,
  recording: {
    clock: [{ is: 'start', currentTimeMillis: START, elapsedRealtimeNanos: 0, boot_count: 1 }],
    geomagneticField: { declination: -1.5, inclination: 50, fieldStrength: 44_000 },
    gps: [place(0, { altitude: 71.5, mslAltitudeMeters: 20 })],
    network: [place(30, { provider: 'network' })],
    nmea: [
      said(0, '$GNGSA,A,3,01,02,03,04,05,06,07,08,,,,,1.9,0.9,1.7*2F\r\n'),
      said(0, '$GPGGA,090000.00,3842.0,N,00906.0,W,2,11,0.9,20.0,M,51.5,M,1.0,0120*61\r\n'),
      said(30, '$GPGGA,090030.00,,,,,0,00,99.9,,M,,M,,*61<&>\r\n'),
    ],
  },
  corrections: [],
  result: {
    kind: 'foot',
    distanceM: 84,
    climbM: 2,
    outline: [],
    stretches: [],
    startMoved: 0,
    endMoved: 0,
    readFrom: { at: [], jumps: [] },
    path: {
      v: 1,
      t: [0, 30, 60],
      lat: [38.7, 38.700_000_04, 38.71],
      lon: [-9.1, 0.000_000_2, -9.12],
      h: [20.123, null, -3],
      after: [2],
      air: false,
    },
  },
}
