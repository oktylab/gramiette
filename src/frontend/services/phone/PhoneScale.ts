import { readings } from '@/shared/schemas/body/readings'
import { addDays } from '@/shared/utils/days'
import { PHONE_HEALTH } from '@/frontend/config/phone'
import { ask } from '@/frontend/services/api/apiRequest'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { callNative, codeOf, hasPlugin } from './phoneBridge'
import { allowHealth, type PhoneHealthAccess } from './phoneHealth'
import { PhoneOneAtATime } from './PhoneOneAtATime'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Reading {
  at: string
  value: number
  id: string
  app: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class PhoneScale {
  private readonly reads = new PhoneOneAtATime<number>()
  private taken = ''
  private readonly listeners = new EventListeners()
  readonly subscribe = this.listeners.subscribe

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async enable(): Promise<PhoneHealthAccess> {
    const access = await allowHealth({ what: 'read' })
    if (access !== 'on') return access
    storageValues.healthRead.change({ on: true, blocked: false })
    void this.sync(true)
    return access
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  disable(): void {
    storageValues.healthRead.change({ on: false, blocked: false })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  readOnlyFrom(id: string | null): void {
    storageValues.healthRead.change({ only: id })
    void this.sync(true)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async sync(isAgain = false): Promise<number> {
    const { on, only } = storageValues.healthRead.get()
    if (!hasPlugin('Health') || !on) return 0
    if (this.reads.now && isAgain) {
      await this.reads.now
      return this.sync(true)
    }
    return this.reads.run(async () => {
      try {
        return await this.read(only, isAgain)
      } catch (error) {
        if (codeOf(error) === 'permission') storageValues.healthRead.change({ blocked: true })
        return 0
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async read(only: string | null, isAgain: boolean): Promise<number> {
    const date = addDays(clockCalendar.localISO(), -PHONE_HEALTH.daysRead)
    const { weight, bodyFat } = await callNative<Record<'weight' | 'bodyFat', Reading[]>>('Health', 'readings', {
      date,
    })
    const all = [...weight, ...bodyFat]
    this.noteSources(all)
    const wanted = (found: Reading[]): Omit<Reading, 'id'>[] =>
      found
        .filter(({ id }) => !only || id === only)
        .map(({ at, value, app }) => ({ at, value, app: app.trim().slice(0, 80) || 'Health Connect' }))
    const body = { weight: wanted(weight), bodyFat: wanted(bodyFat) }
    const sent = JSON.stringify(body)
    if (!all.length || (!isAgain && sent === this.taken)) return 0
    const changed = await ask(readings.import, { body })
    this.taken = sent
    const days = changed.weight + changed.bodyFat
    if (days) this.listeners.tell()
    return days
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private noteSources(found: Reading[]): void {
    const { blocked, sources: before } = storageValues.healthRead.get()
    const sources = [...new Map(found.map(({ id, app }) => [id, { id, app }])).values()]
    if (!blocked && JSON.stringify(sources) === JSON.stringify(before)) return
    storageValues.healthRead.change({ blocked: false, sources: sources.length ? sources : before })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const phoneScale = new PhoneScale()
