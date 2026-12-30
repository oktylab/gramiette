import { z } from 'zod'
import { Listeners } from '@/page/Listeners'
import { toast } from '@/page/app/toasts'
import { isFull } from './isFull'
import { downloadNotice } from '@/page/native/downloadNotice'
import { StoredValue } from '@/page/storage/StoredValue'
import type { Place } from '@/rules/activity/distance'
import { type Area, isInArea, packsAt, packsOf } from './area'
import { AreaLoad, type AreaProgress } from './AreaLoad'
import { nameOfArea } from './known/nameOfArea'
import { packStore } from './PackStore'

const Kept = z.object({
  id: z.string(),
  name: z.string(),
  lat: z.number(),
  lon: z.number(),
  x: z.number(),
  y: z.number(),
  across: z.number(),
  /** its files that are on the phone, and how large each is */
  packs: z.record(z.string(), z.number()),
  isWhole: z.boolean(),
  /** by the person, so that it does not go on by itself */
  isStopped: z.boolean(),
})
const Stored = z.object({ maps: z.array(Kept).catch([]) })
export type OfflineMap = z.infer<typeof Kept>

export interface Offline {
  maps: OfflineMap[]
  /** the one that is loaded now */
  going: { id: string; progress: AreaProgress } | null
  /** those after it */
  waiting: string[]
}

// What the phone writes beside the progress, in the language of the person.
export interface NoticeWords {
  going: string
  done: string
  /** the phone has no room for more */
  full: string
}

// Longer than the message with Undo stays.
const SWEEP_MS = 8000
const stored = new StoredValue('portion.maps', Stored)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The maps on the phone. One place is loaded after the other, and one that was cut off goes on where it stopped.
class OfflineMaps {
  private state: Offline | null = null
  private keys: Set<string> | null = null
  private load: AreaLoad | null = null
  private words: NoticeWords = { going: '', done: '', full: '' }
  private readonly listeners = new Listeners()
  readonly subscribe = this.listeners.subscribe

  readonly now = (): Offline => (this.state ??= { maps: stored.get().maps, going: null, waiting: [] })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  has(place: Place): boolean {
    this.keys ??= new Set(this.now().maps.flatMap(({ packs }) => Object.keys(packs)))
    const { keys } = this
    return packsAt(place).every((key) => keys.has(key))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The one around a place that was begun and is not whole yet.
  begunAt(place: Place): OfflineMap | null {
    return this.now().maps.find((map) => !map.isWhole && isInArea(map, place)) ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Also to go on with one that was stopped.
  download(area: Area, words: NoticeWords): void {
    const { maps, waiting, going } = this.now()
    this.words = words
    if (going?.id === area.id || waiting.includes(area.id)) return
    const isNew = !maps.some(({ id }) => id === area.id)
    const { id, lat, lon, x, y, across } = area
    this.change({
      ...(isNew && {
        maps: [...maps, { id, lat, lon, x, y, across, name: '', packs: {}, isWhole: false, isStopped: false }],
      }),
      waiting: [...waiting, id],
    })
    this.edit(id, { isStopped: false })
    if (!going) void this.run()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Those the phone or the network has cut off.
  goOn(words: NoticeWords): void {
    void this.sweep()
    for (const map of this.now().maps) if (!map.isWhole && !map.isStopped) this.download(map, words)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(id: string): void {
    const { going, waiting } = this.now()
    this.change({ waiting: waiting.filter((one) => one !== id) })
    this.edit(id, { isStopped: true })
    // nothing of it came: it is as if it was never asked for
    this.change({ maps: this.now().maps.filter((map) => map.id !== id || Object.keys(map.packs).length) })
    if (going?.id === id) this.load?.stop()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Answers how to take it back. The files go a little later, and only those no other map shares.
  remove(id: string): () => void {
    this.stop(id)
    const map = this.now().maps.find((one) => one.id === id)
    this.change({ maps: this.now().maps.filter((one) => one.id !== id) })
    setTimeout(() => void this.sweep(), SWEEP_MS)
    return () => map && this.change({ maps: [...this.now().maps, map] })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async forget(): Promise<void> {
    this.load?.stop()
    this.change({ maps: [], waiting: [] })
    await packStore.forget()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async run(): Promise<void> {
    for (let map = this.nextMap(); map; map = this.nextMap()) {
      const { id } = map
      const name = map.name || (await nameOfArea(map).catch(() => ''))
      // it was stopped while its name was looked up
      if (this.now().maps.find((one) => one.id === id)?.isStopped !== false) continue
      const packs = this.sharedWith(map)
      this.edit(id, { name, packs })
      this.load = new AreaLoad(
        packsOf(map),
        new Set(Object.keys(packs)),
        (key, size) => this.keep(id, key, size),
        (progress) => this.step(id, name, progress),
      )
      const end = await this.load.run().then(
        () => 'whole' as const,
        (error: unknown) => (isFull(error) ? ('full' as const) : ('cut' as const)),
      )
      const isWhole = end === 'whole'
      this.load = null
      if (end === 'full') this.giveUp(id, name)
      if (isWhole) this.edit(id, { isWhole })
      if (isWhole) downloadNotice.done({ title: name || this.words.going, text: this.words.done })
    }
    this.change({ going: null })
    downloadNotice.end()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // It would only fail again by itself, so it waits for a tap.
  private giveUp(id: string, name: string): void {
    this.edit(id, { isStopped: true })
    toast(this.words.full, { bad: true, about: name })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Its files that are there already, its own and those of the maps it overlaps.
  private sharedWith(map: OfflineMap): Record<string, number> {
    const there = new Map(this.now().maps.flatMap(({ packs }) => Object.entries(packs)))
    return Object.fromEntries(
      packsOf(map).flatMap(({ key }) => {
        const size = there.get(key)
        return size === undefined ? [] : [[key, size]]
      }),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private nextMap(): OfflineMap | null {
    const { waiting, maps } = this.now()
    const map = maps.find(({ id }) => id === waiting[0])
    if (map) this.change({ waiting: waiting.slice(1) })
    return map ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private keep(id: string, key: string, size: number): void {
    const map = this.now().maps.find((one) => one.id === id)
    if (map) this.edit(id, { packs: { ...map.packs, [key]: size } })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private step(id: string, name: string, progress: AreaProgress): void {
    this.change({ going: { id, progress } })
    downloadNotice.show({ title: name || this.words.going, text: this.words.going, percent: percentOf(progress) })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private edit(id: string, part: Partial<OfflineMap>): void {
    this.change({ maps: this.now().maps.map((map) => (map.id === id ? { ...map, ...part } : map)) })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private change(part: Partial<Offline>): void {
    this.state = { ...this.now(), ...part }
    if (part.maps) {
      this.keys = null
      stored.change({ maps: part.maps })
    }
    this.listeners.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Files that belong to no map any more.
  private async sweep(): Promise<void> {
    const keys = await packStore.keys().catch(() => [])
    const plans = this.now().maps.flatMap(packsOf)
    const known = new Set(plans.map(({ key }) => key))
    await packStore.remove(keys.filter((key) => !known.has(key)))
  }
}

export const offlineMaps = new OfflineMaps()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function percentOf(progress: AreaProgress): number {
  const shares = Object.values(progress).map(({ share }) => share)
  return Math.floor((100 * shares.reduce((sum, share) => sum + share, 0)) / shares.length)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sizeOf({ packs }: OfflineMap): number {
  return Object.values(packs).reduce((sum, size) => sum + size, 0)
}
