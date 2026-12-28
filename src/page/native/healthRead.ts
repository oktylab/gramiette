import { z } from 'zod'
import { bodyWeights } from '@/contracts/bodyWeights'
import { healthReadings } from '@/contracts/healthReadings'
import { measurements } from '@/contracts/measurements'
import { addDays } from '@/domain/days'
import { ask, invalidate } from '@/page/api/ask'
import { localISO } from '@/page/format/days'
import { StoredValue } from '@/page/storage/StoredValue'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { allowHealth, type HealthAccess } from './health'
import { callNative, codeOf, hasPlugin } from './native'
import { OneAtATime } from './OneAtATime'

// Asked for each time; the engine takes the first reading of each morning, and a value the person typed stays.
const DAYS = 30
const APP_NAME_MAX = 80

const HealthRead = z.object({
  on: z.boolean().default(false),
  /** the permission was taken back in Android's settings: the switch asks again */
  blocked: z.boolean().default(false),
  /** the apps that had readings */
  sources: z.array(z.object({ id: z.string(), app: z.string() })).default([]),
  /** the one app to believe; null: all */
  only: z.string().nullable().default(null),
})
export type HealthRead = z.infer<typeof HealthRead>

interface Reading {
  at: string
  value: number
  id: string
  app: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class ScaleReader {
  readonly kept = new StoredValue('app-health-read', HealthRead)
  private readonly reads = new OneAtATime<number>()
  // The readings handed over last, so that the same ones are not sent again.
  private taken = ''

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // How many days got a new value. Never throws.
  async sync(again = false): Promise<number> {
    const { on, only } = this.kept.get()
    if (!hasPlugin('Health') || !on) return 0
    if (this.reads.now && again) {
      await this.reads.now
      return this.sync(true)
    }
    return this.reads.run(async () => {
      try {
        return await this.read(only, again)
      } catch (error) {
        if (codeOf(error) === 'permission') this.kept.change({ blocked: true })
        return 0
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async read(only: string | null, again: boolean): Promise<number> {
    const date = addDays(localISO(), -DAYS)
    const { weight, bodyFat } = await callNative<Record<'weight' | 'bodyFat', Reading[]>>('Health', 'readings', {
      date,
    })
    const all = [...weight, ...bodyFat]
    this.noteSources(all)
    const wanted = (readings: Reading[]): Omit<Reading, 'id'>[] =>
      readings
        .filter(({ id }) => !only || id === only)
        .map(({ at, value, app }) => ({ at, value, app: app.trim().slice(0, APP_NAME_MAX) || 'Health Connect' }))
    const body = { weight: wanted(weight), bodyFat: wanted(bodyFat) }
    const sent = JSON.stringify(body)
    if (!all.length || (!again && sent === this.taken)) return 0
    const { changed } = await ask(healthReadings.save, { body })
    this.taken = sent
    if (changed.weight) invalidate(bodyWeights)
    if (changed.bodyFat) invalidate(measurements)
    return changed.weight + changed.bodyFat
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private noteSources(readings: Reading[]): void {
    const { blocked, sources: before } = this.kept.get()
    const found = [...new Map(readings.map(({ id, app }) => [id, { id, app }])).values()]
    if (!blocked && JSON.stringify(found) === JSON.stringify(before)) return
    this.kept.change({ blocked: false, sources: found.length ? found : before })
  }
}

const scale = new ScaleReader()

export const useHealthRead = (): HealthRead => useStoredValue(scale.kept)

export const syncReadings = (again = false): Promise<number> => scale.sync(again)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function enableHealthRead(): Promise<HealthAccess> {
  const access = await allowHealth({ what: 'read' })
  if (access !== 'on') return access
  scale.kept.change({ on: true, blocked: false })
  void scale.sync(true)
  return access
}

// What was read stays in the app, with its source.
export const disableHealthRead = (): void => scale.kept.change({ on: false, blocked: false })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readOnlyFrom(id: string | null): void {
  scale.kept.change({ only: id })
  void scale.sync(true)
}
