import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { ActivityClock } from '@/shared/schemas/activity/activities'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import type { MapAlong } from '@/frontend/services/map/along/MapAlong'
import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { RecorderBrowserPlaces } from './RecorderBrowserPlaces'
import { RecorderPhonePlaces } from './RecorderPhonePlaces'
import type { RecorderPlaces, RecorderRun } from './recorderPlaces'
import { activityNoFixes, activityWithLines } from '@/frontend/utils/activity/activityWithLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecorderRecorded {
  id: string | null
  fixes: Fixes
  lines: number
  clock: ActivityClock | null
  isOff: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Recorder {
  private readonly nothing: RecorderRecorded = {
    id: null,
    fixes: activityNoFixes(),
    lines: 0,
    clock: null,
    isOff: false,
  }
  private source: RecorderPlaces | null = null
  private recorded = this.nothing
  private reading: Promise<RecorderRecorded> = Promise.resolve(this.nothing)
  private switching: Promise<void> = Promise.resolve()
  private map: MapAlong | null = null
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
      if ((await this.places.allowed()) === 'yes') await this.places.start(run)
    })

  readonly pause = (): Promise<void> => this.change(() => this.places.pause())

  readonly stop = (): Promise<void> => this.change(() => this.places.stop())

  readonly settled = async (id: string): Promise<RecorderRecorded> => {
    await this.switching
    return this.read(id)
  }

  readonly read = (id: string): Promise<RecorderRecorded> => {
    this.reading = this.reading.then(() => this.readNew(id)).catch(() => this.recorded)
    return this.reading
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private change(work: () => Promise<void>): Promise<void> {
    this.switching = this.switching.then(work).catch(() => undefined)
    return this.switching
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
  private async readNew(id: string): Promise<RecorderRecorded> {
    const before = this.recorded.id === id ? this.recorded : { ...this.nothing, id }
    const { lines, clock, isOff: isSilent } = await this.places.read(id, before.lines)
    const isOff = isSilent || (!clock && (await this.places.allowed()) !== 'yes')
    const isSame = isOff === before.isOff && JSON.stringify(clock) === JSON.stringify(before.clock)
    if (before === this.recorded && !lines.length && isSame) return before
    const fixes = lines.length ? await this.along(id, activityWithLines(before.fixes, lines)) : before.fixes
    this.recorded = { id, clock, isOff, fixes, lines: before.lines + lines.length }
    this.listeners.tell()
    return this.recorded
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recorder = new Recorder()
