import { MAP_FILL } from '@/frontend/config/map/mapOffline'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { ask, refusedFrom } from '@/frontend/services/api/apiRequest'
import { EventAfterPause } from '@/frontend/services/events/EventAfterPause'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { type EndpointSpec, pathTo } from '@/shared/core/endpoint'
import { activities } from '@/shared/schemas/activity/activities'
import type { ActivityUnmapped } from '@/shared/schemas/activity/activityFill'
import type { MapFillAnswer } from './mapFill.worker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface MapFillView {
  isOpen: (id: string) => boolean
  refresh: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapFill {
  private readonly view: MapFillView
  private readonly unreadable = new Set<string>()
  private readonly look = new EventAfterPause(() => void this.run().catch(() => undefined), MAP_FILL.quietMs)
  private worker: Worker | null = null
  private isRunning = false
  private isOver = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(view: MapFillView) {
    this.view = view
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start(): () => void {
    const leaves = [mapOffline.subscribe(this.look.soon), apiEngine.writes.subscribe(this.look.soon)]
    this.look.soon()
    return () => {
      this.isOver = true
      this.look.stop()
      for (const leave of leaves) leave()
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async run(): Promise<void> {
    if (this.isRunning) return this.look.soon()
    const { maps, going, waiting } = mapOffline.now()
    if (this.isOver || going || waiting.length || !maps.length) return
    this.isRunning = true
    try {
      await this.fillAll()
    } finally {
      this.isRunning = false
      this.worker?.terminate()
      this.worker = null
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fillAll(): Promise<void> {
    const { items } = await ask(activities.unmapped, {})
    let left = items.filter((item) => this.newFor(item).length)
    let hasNew = false
    while (left.length && !this.isOver && !(await this.isRecording())) {
      const next = left.find(({ id }) => this.view.isOpen(id)) ?? left[0]
      if (!next) break
      left = left.filter((one) => one !== next)
      const since = performance.now()
      const isNew = await this.fill(next).catch(() => false)
      hasNew ||= isNew
      if (isNew && this.view.isOpen(next.id)) this.view.refresh()
      const rest = Math.max(MAP_FILL.restLeastMs, MAP_FILL.restTimes * (performance.now() - since))
      await new Promise((resolve) => setTimeout(resolve, rest))
    }
    if (!hasNew) return
    this.view.refresh()
    apiEngine.writes.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async isRecording(): Promise<boolean> {
    const { item } = await ask(activities.going, {})
    return item !== null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private newFor({ id, unmapped }: ActivityUnmapped): string[] {
    const here = unmapped ? unmapped.filter((key) => mapOffline.hasPack(key)) : ['']
    return here.map((key) => `${id} ${key}`).filter((one) => !this.unreadable.has(one))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fill(item: ActivityUnmapped): Promise<boolean> {
    const params = { id: item.id }
    const filled = await this.filledFrom(await this.bytesOf(activities.get, params))
    const answer = filled && (await this.bytesOf(activities.fill, params, filled.body))
    const kept = answer && activities.fill.answer.parse(JSON.parse(new TextDecoder().decode(answer))).item
    if (!filled) for (const one of this.newFor(item)) this.unreadable.add(one)
    if (!kept) return false
    for (const one of this.newFor(kept)) this.unreadable.add(one)
    return filled.isNew
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async bytesOf(endpoint: EndpointSpec, params: { id: string }, body?: ArrayBuffer): Promise<ArrayBuffer> {
    const { method } = endpoint
    const headers = { 'content-type': 'application/json' }
    const answer = await apiEngine.fetch(pathTo(endpoint, { params }), { method, ...(body && { body, headers }) })
    if (!answer.ok) throw await refusedFrom(answer)
    return answer.arrayBuffer()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private filledFrom(walk: ArrayBuffer): Promise<MapFillAnswer['filled']> {
    const worker = (this.worker ??= new Worker(new URL('./mapFill.worker.ts', import.meta.url), { type: 'module' }))
    return new Promise((resolve) => {
      worker.onmessage = ({ data }: MessageEvent<MapFillAnswer>) => resolve(data.filled)
      worker.onerror = () => {
        worker.terminate()
        this.worker = null
        resolve(null)
      }
      worker.postMessage(walk, [walk])
    })
  }
}
