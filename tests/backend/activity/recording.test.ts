import { describe, expect } from 'vitest'
import { z } from 'zod'
import { activities, type Activity } from '@/shared/schemas/activity/activities'
import { recordings } from '@/shared/schemas/activity/recordings'
import { sources } from '@/shared/schemas/foods/sources'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { degrees, fixesOf } from '../../plugins/builders/fixes'
import {
  clockLine,
  compassLine,
  finishWith,
  keepLines,
  lineOf,
  placeLine,
  pressureLine,
  stepLines,
} from '../../plugins/builders/recording'
import { it as base } from '../../plugins/it/activity'
import { installed } from '../../plugins/shippedTables'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'walk',
    ({ at }) =>
      (from: number, to: number): string[] =>
        Array.from({ length: to - from + 1 }, (_, i) => {
          const t = from + i
          return placeLine({ t, lat: degrees(1.4 * t), lon: 0, h: 100, acc: 4, speed: 1.4 }, at(0))
        }),
  )
  .extend('kept', ({ app, at, start }) => async (lines: string[], minutes = 9): Promise<Activity> => {
    const { id } = await start()
    await keepLines(app, id, lines)
    const { item } = await app.ask(activities.finish, { params: { id }, body: { at: at(minutes), along: {} } })
    if (!item) throw new Error('nobody moved')
    return item
  })
  .extend(
    'exported',
    ({ app }) =>
      async (): Promise<string> =>
        (await app.file(dataFiles.export, {})).text,
  )
  .extend('takenIn', ({ app }) => async (text: string, id: string): Promise<Activity> => {
    await app.ask(dataFiles.import, { body: new Blob([text]) })
    return (await app.ask(activities.get, { params: { id } })).item
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what the phone recorded', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is read in the order it was measured, without what lies before the start or in a pause', async ({
    at,
    walk,
    kept,
  }) => {
    const old = placeLine({ t: -40, lat: 0, lon: 0, acc: 4 }, at(0))
    const justBefore = placeLine({ t: -3, lat: 0, lon: 0, acc: 4 }, at(0))
    const inPause = placeLine({ t: 150, lat: degrees(140), lon: 0, acc: 4 }, at(0))
    const network = placeLine({ t: 50.5, lat: degrees(70), lon: 0, acc: 20, isOfNetworks: true }, at(0))
    const { fixes, track } = await kept([
      clockLine('start', 0, at(0)),
      old,
      justBefore,
      ...walk(1, 100),
      network,
      ...walk(100, 100),
      clockLine('pause', 100.5, at(0)),
      inPause,
      clockLine('resume', 200, at(0)),
      ...walk(200, 300),
      '{"gps":{"latitude":1',
    ])
    expect(fixes?.t.slice(0, 2), 'the one from just before is where it starts').toEqual([0, 1])
    expect(fixes?.t.slice(50, 53), 'a late one stands where it was measured').toEqual([50, 50.5, 51])
    expect(fixes?.networks).toEqual([51])
    expect(fixes?.t.slice(101, 103)).toEqual([100, 200])
    expect(fixes?.after).toEqual([102])
    expect(fixes?.t).toHaveLength(203)
    expect(track.after).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on by the clock of the day when the phone was started again on the way', async ({ at, kept }) => {
    const place = (t: number, nanos: number): string =>
      lineOf('gps', { provider: 'gps', time: 0, elapsedRealtimeNanos: nanos, latitude: degrees(1.4 * t), longitude: 0 })
    const again = { currentTimeMillis: Date.parse(at(5)), elapsedRealtimeNanos: 20e9, boot_count: 2 }
    const { fixes } = await kept([
      clockLine('start', 0, at(0)),
      ...Array.from({ length: 200 }, (_, t) => place(t, (Date.parse(at(0)) + t * 1000) * 1e6)),
      lineOf('clock', { is: 'resume', ...again }),
      ...Array.from({ length: 200 }, (_, i) => place(300 + i, (20 + i) * 1e9)),
    ])
    expect([fixes?.t[199], fixes?.t[200], fixes?.t.at(-1)]).toEqual([199, 300, 499])
    expect(fixes?.after).toEqual([200])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its height over the sea from the phone, else from what the satellites say of the sea', async ({
    at,
    kept,
  }) => {
    const places = Array.from({ length: 300 }, (_, t) => {
      const nanos = (Date.parse(at(0)) + t * 1000) * 1e6
      const where = { latitude: degrees(1.4 * t), longitude: 0, altitude: 250, accuracy: 4 }
      const own = t < 100 ? { mslAltitudeMeters: 201 } : {}
      return lineOf('gps', { provider: 'gps', time: 0, elapsedRealtimeNanos: nanos, ...where, ...own })
    })
    const said = (message: string): string => lineOf('nmea', { message, timestamp: 0 })
    const sea = [said('$GPGSV,1,1,00*79\r\n'), said('$GPGGA,090001,45,N,5,E,1,24,0.5,200.5,M,49.5,M,,*61\r\n')]
    const { fixes } = await kept([clockLine('start', 0, at(0)), ...sea, ...places])
    expect([fixes?.h[0], fixes?.h.at(-1)]).toEqual([201, 200.5])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the engine every reading as Android gave it, each at its own moment and none put onto another', async ({
    at,
    walk,
    kept,
  }) => {
    const moments = [0.2, 0.4, 150, 201.3]
    const compass = moments.map((t) => compassLine(t, 90 + t, at(0)))
    const pressure = moments.map((t) => pressureLine(t, 1000 + t, at(0)))
    const field = { declination: 2, inclination: 60, fieldStrength: 47_000 }
    const [began, ...places] = walk(0, 100)
    const lines = [clockLine('start', 0, at(0)), lineOf('geomagneticField', field), began ?? '', ...compass.slice(0, 2)]
    lines.push(
      ...pressure.slice(0, 2),
      ...places,
      clockLine('pause', 100.5, at(0)),
      compass[2] ?? '',
      pressure[2] ?? '',
    )
    const { fixes } = await kept([
      ...lines,
      clockLine('resume', 200, at(0)),
      ...walk(200, 300),
      compass[3] ?? '',
      pressure[3] ?? '',
    ])
    const told = (all: string[]): unknown[] =>
      [0, 1, 3].flatMap((i) => Object.values(z.looseObject({}).parse(JSON.parse(all[i] ?? '{}'))))
    expect(fixes?.heard?.compass, 'nothing of a pause').toEqual({
      t: [0.2, 0.4, 201.3],
      events: told(compass),
    })
    expect(fixes?.heard?.pressure).toEqual({ t: [0.2, 0.4, 201.3], events: told(pressure) })
    expect(fixes?.heard?.geomagneticField).toEqual(field)
    expect(fixes?.heard?.places).toHaveLength(202)
    expect(
      fixes?.air.every((hPa) => hPa === null),
      'the pressure lies on no place',
    ).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says each second where the phone pointed', async ({ app, at, walk, kept }) => {
    const turned = (t: number, east: number): string => {
      const half = (-east * Math.PI) / 360
      const values = [0, 0, Math.sin(half), Math.cos(half)]
      return lineOf('compass', { values, accuracy: 3, timestamp: (Date.parse(at(0)) + t * 1000) * 1e6 })
    }
    const field = lineOf('geomagneticField', { declination: 2, inclination: 60, fieldStrength: 47_000 })
    const { id } = await kept([
      clockLine('start', 0, at(0)),
      field,
      turned(1, 10),
      turned(1.5, 88),
      turned(3, 268),
      ...walk(1, 300),
    ])
    const { item } = await app.ask(recordings.headings, { params: { id } })
    expect(item.t).toEqual([1, 3])
    expect(item.degrees.map((degree) => Math.round(degree ?? -1))).toEqual([90, 270])
    const nobody = { id: crypto.randomUUID() }
    expect(await app.refusal(recordings.headings, { params: nobody })).toBe('not_found')
    const sent = { query: { source: 'gps' }, body: new Blob(['{}']) } as const
    expect(await app.refusal(recordings.save, { params: nobody, ...sent })).toBe('not_found')
    expect(await app.refusal(recordings.save, { params: { id }, ...sent })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a recorded way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('uses the map it is given and keeps nothing of it', async ({ app, at, start, exported }) => {
    const { id, startedAt } = await start()
    const fixes = fixesOf(501, (t) => ({ north: 1.4 * t, h: 100 + (t % 40) }))
    const ground = fixes.t.map((t) => 200 + t / 20)
    const done = await finishWith(app, { id, at: at(9), startedAt }, { ...fixes, ground })
    expect(done?.climbM).toBeGreaterThanOrEqual(22)
    expect(done?.climbM).toBeLessThanOrEqual(27)
    expect(done?.fixes?.ground).toBeUndefined()
    expect(await exported()).not.toMatch(/"(ground|streets)"/)
    const corrections = [{ from: 100, to: 200, is: 'stop' as const }]
    const climbs = async (along: object, of = id): Promise<number | null> =>
      (await app.ask(activities.correct, { params: { id: of }, body: { corrections, along } })).item.climbM
    const withMap = await climbs({ ground })
    expect(withMap, 'where the map is there').toBeGreaterThan(10)
    expect(withMap).toBeLessThan(27)
    const other = await start(20)
    await finishWith(app, { id: other.id, at: at(29), startedAt: other.startedAt }, fixes)
    expect(await climbs({}), 'where it was deleted, like one that never had it').toBe(await climbs({}, other.id))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its recording again when it was deleted by mistake, and loses it at a later start', async ({
    app,
    walked,
  }) => {
    const { kcal: _kcal, ...done } = await walked()
    const params = { id: done.id }
    installed({})
    for (const places of [done.fixes?.t.length, 0]) {
      await app.ask(activities.remove, { params })
      if (!places) await app.ask(sources.bring, {})
      await app.ask(activities.restore, { body: done })
      const { fixes } = (await app.ask(activities.get, { params })).item
      expect.soft(fixes?.t, `${places} places`).toHaveLength(places ?? -1)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes into the file of the diary as the phone said it, one reading a line, and comes back the same', async ({
    app,
    at,
    walk,
    kept,
    exported,
    takenIn,
  }) => {
    const reading = { message: '$GPGGA,"1",\n', timestamp: 5, later: { more: [1] } }
    const steps = [...stepLines(1, 52_341, at(0)), ...stepLines(1.5, 52_342, at(0))]
    const done = await kept([clockLine('start', 0, at(0)), lineOf('nmea', reading), ...steps, ...walk(1, 300)])
    const { name, type } = await app.file(dataFiles.export, {})
    expect([name.endsWith('.json.gz'), type.startsWith('application/gzip')]).toEqual([true, true])
    const file = await exported()
    expect(file.split('\n')).toContain(JSON.stringify(reading))
    for (const source of ['stepDetector', 'stepCounter']) {
      const start = `{"${source}":`
      const said = steps.filter((line) => line.startsWith(start)).map((line) => line.slice(start.length, -1))
      expect(said, 'two steps').toHaveLength(2)
      expect(file, 'each in the list of its sensor').toContain(`"${source}": [\n${said.join(',\n')}\n]`)
    }
    const inOneLine = JSON.stringify(JSON.parse(file))
    for (const [how, text] of Object.entries({ file, inOneLine })) {
      expect(await takenIn(text, done.id), how).toEqual(done)
      const again = (all: string): string => all.replace(/"(exportedAt|createdAt|updatedAt)": ".*"/g, '')
      expect(again(await exported()), how).toBe(again(file))
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes into a file of its own with every source, and comes back from it with all that fits', async ({
    app,
    at,
    date,
    walk,
    kept,
  }) => {
    const sensor = { name: 'Compass', vendor: 'x', type: 11, stringType: 'rotation', power: 0.5 }
    const { id } = await kept([
      clockLine('start', 0, at(0)),
      lineOf('sensors', { compass: sensor }),
      lineOf('geomagneticField', { declination: 2, inclination: 60, fieldStrength: 47_000 }),
      lineOf('nmea', { message: '$GPGGA,<1>,&\r\n', timestamp: 5, later: { more: [1] } }),
      compassLine(1, 90, at(0)),
      pressureLine(1, 1000, at(0)),
      ...stepLines(1, 52_341, at(0)),
      placeLine({ t: 50.5, lat: degrees(70), lon: 0, acc: 20, isOfNetworks: true }, at(0)),
      ...walk(1, 300),
      clockLine('finish', 300, at(0)),
    ])
    const params = { id }
    const corrections = [{ from: 100, to: 200, is: 'stop' as const }]
    const { item: done } = await app.ask(activities.correct, { params, body: { corrections } })
    await app.ask(activities.fill, { params, body: { unmapped: ['12/1/2'], way: null } })
    const { text } = await app.file(activities.file, { params })
    const own = z.looseObject({ recording: z.looseObject({}) }).parse(JSON.parse(text))
    expect(Object.keys(own.recording)).toEqual([
      'clock',
      'sensors',
      'geomagneticField',
      'gps',
      'network',
      'compass',
      'pressure',
      'stepDetector',
      'stepCounter',
      'nmea',
    ])
    expect(Object.keys(own)).not.toEqual(expect.arrayContaining(['userId', 'goingSince']))

    const fixes = { ...fixesOf(300, (t) => ({ north: t })), line: 'satellites' as const }
    const other = { id: crypto.randomUUID(), date: '2026-11-05', startedAt: at(20), finishedAt: at(25) }
    const bring = async (what: object, of = id): Promise<Activity> => {
      await app.ask(activities.remove, { params }).catch(() => null)
      const body = { ...other, kind: null, fromApp: 'gpx', fixes, own: { ...own, ...what } } as const
      expect((await app.ask(activities.import, { body })).item?.id).toBe(of)
      return (await app.ask(activities.get, { params: { id: of } })).item
    }
    expect(await bring({}), 'the same, and it says that it was brought').toEqual({ ...done, fromApp: 'gramiette' })
    const { text: whole } = await app.file(activities.file, { params })
    expect(whole.replace('"fromApp":"gramiette"', '"fromApp":null')).toBe(text)

    const again = await bring({ result: { path: 'broken' }, recording: { ...own.recording, compass: [{ x: 1 }] } })
    expect(again, 'worked out anew from what the phone heard').toMatchObject({ date, track: done.track, corrections })
    expect((await app.ask(recordings.headings, { params })).item.t, 'without the source that is broken').toEqual([])
    const standard = await bring({ id: 7, result: 1, recording: null }, other.id)
    expect(standard, 'else from the places every program knows').toMatchObject({ startedAt: at(20), corrections: [] })
    expect(standard.distanceM).toBeCloseTo(299, -1)
    expect(await app.refusal(activities.file, { params: { id: crypto.randomUUID() } })).toBe('not_found')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way from before', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens from an export of the version before with everything it had', async ({
    app,
    at,
    date,
    straight,
    exported,
    takenIn,
  }) => {
    const fixes = straight(500)
    const more = {
      heading: fixes.t.map((t) => t % 360),
      ground: fixes.t.map((t) => 200 + t / 20),
      streets: [{ kind: 'path', lat: [0, degrees(700)], lon: [0, 0] }],
      networks: [3],
    }
    const id = crypto.randomUUID()
    const times = { startedAt: at(0), finishedAt: at(9) }
    const body = { id, date, ...times, kind: null, fromApp: 'gpx', fixes: { ...fixes, ...more } } as const
    await app.ask(activities.import, { body })
    const { item } = await app.ask(activities.get, { params: { id } })
    expect(item.fixes).toMatchObject(more)
    const before = (await exported()).replace('"version": 4', '"version": 3')
    expect(await takenIn(before, id)).toEqual(item)
    const corrections = [{ from: 100, to: 200, is: 'stop' as const }]
    const { item: corrected } = await app.ask(activities.correct, { params: { id }, body: { corrections } })
    expect(corrected.fixes, 'also when it is put right').toEqual(item.fixes)
  })
})
