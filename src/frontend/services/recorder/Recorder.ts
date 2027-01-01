import type { AlongMap, Fixes } from '@/shared/schemas/activity/activityTrack'
import type { Headings } from '@/shared/schemas/activity/recordings'
import type { ActivityClock, GoingActivity } from '@/shared/schemas/activity/activities'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import type { MapAlong } from '@/frontend/services/map/along/MapAlong'
import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { RecorderBrowserPlaces } from './RecorderBrowserPlaces'
import { RecorderPhonePlaces } from './RecorderPhonePlaces'
import type { RecorderPlaces, RecorderRead, RecorderRun } from './recorderPlaces'
import { noFixes, withSameAlong } from '@/shared/calculations/activity/line/fixes'
import type { ActivityRecording } from '@/frontend/utils/activity/ActivityRecording'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type RecorderGoing = Pick<GoingActivity, 'id' | 'startedAt'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecorderRecorded {
  id: string | null
  fixes: Fixes
  headings: () => Headings
  sensors: readonly string[]
  lines: number
  clock: ActivityClock | null
  isOff: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Reading extends Pick<RecorderRead, 'clock' | 'isOff'> {
  lines: number
  headings: () => Headings
  sensors: readonly string[]
  fixes: Fixes | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Recorder {
  private readonly nothing: RecorderRecorded = {
    id: null,
    fixes: noFixes(),
    headings: () => ({ t: [], degrees: [] }),
    sensors: [],
    lines: 0,
    clock: null,
    isOff: false,
  }
  private source: RecorderPlaces | null = null
  private recorded = this.nothing
  private heardOf: { going: RecorderGoing; to: number; reading: ActivityRecording } | null = null
  private reading: Promise<RecorderRecorded> = Promise.resolve(this.nothing)
  private switching: Promise<void> = Promise.resolve()
  private map: MapAlong | null = null
  private mapping: Promise<void> = Promise.resolve()
  private readonly listeners = new EventListeners()
  readonly subscribe = this.listeners.subscribe

  readonly now = (): RecorderRecorded => this.recorded

  readonly atStart = (): RecorderRecorded => this.nothing

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get places(): RecorderPlaces {
    this.source ??= hasPlugin('Recorder') ? new RecorderPhonePlaces() : new RecorderBrowserPlaces()
    return this.source
  }

  readonly start = (run: RecorderRun): Promise<void> =>
    this.change(async () => {
      if ((await this.places.allowed('place')) === 'yes') await this.places.start(run)
    })

  readonly pause = (): Promise<void> => this.change(() => this.places.pause()).catch(() => undefined)

  readonly stop = (): Promise<void> => this.change(() => this.places.stop()).catch(() => undefined)

  readonly settled = async (going: RecorderGoing): Promise<RecorderRecorded> => {
    await this.switching
    return this.read(going)
  }

  readonly read = (going: RecorderGoing): Promise<RecorderRecorded> => {
    this.reading = this.reading.then(() => this.readNew(going)).catch(() => this.recorded)
    return this.reading
  }

  readonly keep = async (going: RecorderGoing): Promise<AlongMap> => {
    await this.switching
    const file = await this.places.finish(going.id)
    await this.read(going)
    await this.mapping
    if (file) await (await import('./recorderKeep')).recorderKeep(going.id, file)
    const { id, fixes } = this.recorded
    return id === going.id ? { ground: fixes.ground, streets: fixes.streets } : {}
  }

  readonly heard = (): void => {
    if (this.heardOf && this.recorded.clock?.goingSince) void this.read(this.heardOf.going)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private change(work: () => Promise<void>): Promise<void> {
    const changed = this.switching.then(work)
    this.switching = changed.catch(() => undefined)
    return changed
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async along(id: string, fixes: Fixes): Promise<Fixes> {
    try {
      this.map ??= new (await import('@/frontend/services/map/along/MapAlong')).MapAlong()
      return await this.map.of(id, fixes)
    } catch {
      return fixes
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async readNew(going: RecorderGoing): Promise<RecorderRecorded> {
    const { id } = going
    const before = this.recorded.id === id ? this.recorded : { ...this.nothing, id }
    const { lines, clock, isOff: isSilent, fixes: heard, headings, sensors } = await this.newLines(going)
    const isOff = isSilent || (!clock && (await this.places.allowed('place')) !== 'yes')
    const isSame = isOff === before.isOff && JSON.stringify(clock) === JSON.stringify(before.clock)
    if (before === this.recorded && !lines && isSame) return before
    const fixes = heard ? withSameAlong(heard, before.fixes) : before.fixes
    this.recorded = { id, clock, isOff, fixes, headings, sensors, lines: before.lines + lines }
    if (lines) this.mapping = this.mapping.then(() => this.alongMap(id))
    await Promise.race([this.mapping, new Promise((done) => setTimeout(done, 0))])
    this.listeners.tell()
    return this.recorded
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async newLines(going: RecorderGoing): Promise<Reading> {
    const { id, startedAt } = going
    const isSame = this.recorded.id === id && this.heardOf?.going.startedAt === startedAt
    const before = isSame ? this.heardOf : null
    const heardOf = before ?? { going, to: 0, reading: await this.newReading(startedAt) }
    this.heardOf = heardOf
    let lines = 0
    for (;;) {
      const read = await this.places.read(id, heardOf.to)
      heardOf.to = read.to
      lines += read.lines.length
      read.lines.forEach(heardOf.reading.add)
      if (read.isAll) {
        const { clock, isOff } = read
        const { reading } = heardOf
        return {
          clock,
          isOff,
          lines,
          fixes: lines ? reading.fixes() : null,
          headings: () => reading.headings(),
          sensors: reading.sensors(),
        }
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async newReading(startedAt: string): Promise<ActivityRecording> {
    const { ActivityRecording } = await import('@/frontend/utils/activity/ActivityRecording')
    return new ActivityRecording(new Date(startedAt))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async alongMap(id: string): Promise<void> {
    const { fixes } = this.recorded
    if (this.recorded.id !== id) return
    const { streets, ground } = await this.along(id, fixes)
    const now = this.recorded
    if (now.id !== id || (streets === now.fixes.streets && ground === now.fixes.ground)) return
    const isLonger = now.fixes.lat[fixes.lat.length - 1] === fixes.lat.at(-1)
    const under = ground && isLonger && { ground: now.fixes.t.map((_, i) => ground[i] ?? null) }
    this.recorded = { ...now, fixes: { ...now.fixes, ...(streets && { streets }), ...under } }
    this.listeners.tell()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recorder = new Recorder()
