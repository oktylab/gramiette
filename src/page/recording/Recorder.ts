import { Listeners } from '@/core/Listeners'
import type { ActivityClock, Fixes } from '@/domain/activity'
import { MapAlong } from '@/page/atlas/along/MapAlong'
import { hasPlugin } from '@/page/native/bridge'
import { BrowserPlaces } from './BrowserPlaces'
import { PhonePlaces } from './PhonePlaces'
import { NO_FIXES, type Places, type Run } from './places'
import { withLines } from './withLines'

const NOTHING: Recorded = { id: null, fixes: NO_FIXES, lines: 0, clock: null, isOff: false }

export interface Recorded {
  id: string | null
  fixes: Fixes
  lines: number
  clock: ActivityClock | null
  isOff: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Recorder {
  private source: Places | null = null
  private recorded = NOTHING
  private reading: Promise<Recorded> = Promise.resolve(NOTHING)
  private switching: Promise<void> = Promise.resolve()
  private readonly map = new MapAlong()
  private readonly listeners = new Listeners()
  readonly subscribe = this.listeners.subscribe

  readonly now = (): Recorded => this.recorded

  readonly atStart = (): Recorded => NOTHING

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get places(): Places {
    this.source ??= hasPlugin('Recorder') ? new PhonePlaces() : new BrowserPlaces()
    return this.source
  }

  readonly start = (run: Run): Promise<void> =>
    this.change(async () => {
      if ((await this.places.allowed()) === 'yes') await this.places.start(run)
    })

  readonly pause = (): Promise<void> => this.change(() => this.places.pause())

  readonly stop = (): Promise<void> => this.change(() => this.places.stop())

  readonly settled = async (id: string): Promise<Recorded> => {
    await this.switching
    return this.read(id)
  }

  readonly read = (id: string): Promise<Recorded> => {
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
  private async readNew(id: string): Promise<Recorded> {
    const before = this.recorded.id === id ? this.recorded : { ...NOTHING, id }
    const { lines, clock, isOff: isSilent } = await this.places.read(id, before.lines)
    const isOff = isSilent || (!clock && (await this.places.allowed()) !== 'yes')
    const isSame = isOff === before.isOff && JSON.stringify(clock) === JSON.stringify(before.clock)
    if (before === this.recorded && !lines.length && isSame) return before
    const fixes = lines.length ? await this.map.of(id, withLines(before.fixes, lines)) : before.fixes
    this.recorded = { id, clock, isOff, fixes, lines: before.lines + lines.length }
    this.listeners.tell()
    return this.recorded
  }
}

export const recorder = new Recorder()
