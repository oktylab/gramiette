import { z } from 'zod'
import { readings } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { localISO } from '@/page/format/days'
import { callNative, codeOf, hasPlugin } from '@/page/native/bridge'
import { OneAtATime } from '@/page/native/OneAtATime'
import { StoredValue } from '@/page/storage/StoredValue'
import { allowHealth, type HealthAccess } from './health'

const DAYS = 30

const APP_NAME_MAX = 80

export type HealthRead = z.infer<typeof HealthRead>

const HealthRead = z.object({
  on: z.boolean().default(false),
  blocked: z.boolean().default(false),
  sources: z.array(z.object({ id: z.string(), app: z.string() })).default([]),
  only: z.string().nullable().default(null),
})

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
  private taken = ''

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    const { changed } = await ask(readings.saveFromScale, { body })
    this.taken = sent
    const days = changed.weight + changed.bodyFat
    if (days) invalidate(readings)
    return days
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

export const scale = new ScaleReader()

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

export const disableHealthRead = (): void => scale.kept.change({ on: false, blocked: false })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readOnlyFrom(id: string | null): void {
  scale.kept.change({ only: id })
  void scale.sync(true)
}
