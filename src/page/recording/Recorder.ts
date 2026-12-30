import type { ActivityClock, Fixes } from '@/domain/activity'
import { Listeners } from '@/page/Listeners'
import { MapAlong } from '@/page/map/MapAlong'
import { hasPlugin } from '@/page/native/native'
import { BrowserPlaces } from './BrowserPlaces'
import { PhonePlaces } from './PhonePlaces'
import { NO_FIXES, type Places, type Run, withLines } from './places'

export interface Recorded {
  /** the activity these places belong to */
  id: string | null
  fixes: Fixes
  /** lines that were read, also those that said nothing */
  lines: number
  /** null when nothing is recorded for it */
  clock: ActivityClock | null
  /** no place will come: not allowed, or switched off */
  isOff: boolean
}

const NOTHING: Recorded = { id: null, fixes: NO_FIXES, lines: 0, clock: null, isOff: false }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The places of the route that goes on, as far as they were read.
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

  // Also after it was finished: what was recorded so far is still there.
  // Without the permission only the time is counted.
  readonly start = (run: Run): Promise<void> =>
    this.change(async () => {
      if ((await this.places.allowed()) === 'yes') await this.places.start(run)
    })

  readonly pause = (): Promise<void> => this.change(() => this.places.pause())

  readonly stop = (): Promise<void> => this.change(() => this.places.stop())

  // Read once nothing is being switched on or off, when its clock is the true one.
  readonly settled = async (id: string): Promise<Recorded> => {
    await this.switching
    return this.read(id)
  }

  // Only what is new is fetched. Two questions at once would add the same places twice.
  readonly read = (id: string): Promise<Recorded> => {
    this.reading = this.reading.then(() => this.readNew(id)).catch(() => this.recorded)
    return this.reading
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One after the other. A recorder that fails takes nothing with it: the time is counted all the same.
  private change(work: () => Promise<void>): Promise<void> {
    this.switching = this.switching.then(work).catch(() => undefined)
    return this.switching
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async readNew(id: string): Promise<Recorded> {
    const before = this.recorded.id === id ? this.recorded : { ...NOTHING, id }
    const { lines, clock, isOff: isSilent } = await this.places.read(id, before.lines)
    // without the permission nothing is recorded, and nobody should wait for a place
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
