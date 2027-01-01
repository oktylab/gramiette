import { HOUSE_WORK } from '@/frontend/config/houses/houseLook'
import { HOUSE_BODY, HOUSE_FOOT } from '@/frontend/config/houses/houseMesh'
import { mapHouseTiles } from '@/frontend/services/map/houses/MapHouseTiles'
import type { HousePart } from '@/frontend/utils/houses/HousePile'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import { keyOf, type MapSquare } from '@/frontend/utils/map/mapSquare'
import { type MapHouseBody, bodyOf, bytesOf, dropBody, oldestOf } from './mapHouseBody'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Arrival {
  bytes: number
  add: (gl: WebGL2RenderingContext) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapHouseReady extends MapHouseBody {
  key: string
  square: MapSquare
  foot: MapHouseBody & { parts: { first: number; count: number }[] }
  across: number
  base: number
  parts: HousePart[]
  since: number | null
  shadedAt: number
  cameAt: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapHouseStock {
  private readonly came: () => void
  private readonly arrived: Arrival[] = []
  private wanted = new Map<string, number>()
  private readonly tiles = new Map<string, MapHouseReady | null>()
  private readonly parts = new Map<string, MapHouseBody | null>()
  private readonly failedAt = new Map<string, number>()
  private readonly left: MapHouseBody[] = []
  private round = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(came: () => void) {
    this.came = came
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get all(): MapHouseReady[] {
    return [...this.tiles.values()].filter((tile) => tile !== null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  forget(): void {
    this.tiles.clear()
    this.parts.clear()
    this.arrived.length = 0
    this.left.length = 0
    this.round++
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  askAgain(): void {
    this.failedAt.clear()
    this.round++
    for (const [key, tile] of this.tiles) {
      if (tile && !mapTileStore.isGone('ways', tile.square)) continue
      this.tiles.delete(key)
      if (tile) this.left.push(tile, tile.foot)
    }
    const kept = [...this.tiles.keys()]
    for (const [key, body] of this.parts) {
      if (body && kept.some((tile) => key.startsWith(`${tile}/`))) continue
      this.parts.delete(key)
      if (body) this.left.push(body)
    }
    this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tile(square: MapSquare): MapHouseReady | null {
    const key = keyOf(square)
    const tile = this.tiles.get(key)
    if (!tile) this.wanted.set(key, this.wanted.size - HOUSE_WORK.tilesAheadBy)
    if (tile === undefined && !this.isResting(key)) void this.ask(key, square)
    if (!tile) return null
    this.tiles.delete(key)
    this.tiles.set(key, tile)
    return tile
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  part(tile: MapHouseReady, part: number, level: number, far = 0): MapHouseBody | null {
    for (let finer = level; finer > 0; finer--) {
      const key = `${tile.key}/${part}/${finer}`
      const body = this.parts.get(key)
      if (!body && finer === level) this.wanted.set(key, far)
      if (body === undefined && finer === level && !this.isResting(key)) void this.askPart(tile, { part, level })
      if (!body) continue
      this.parts.delete(key)
      this.parts.set(key, body)
      return body
    }
    return null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  take(gl: WebGL2RenderingContext): void {
    this.wanted = new Map()
    for (const body of this.left.splice(0)) dropBody(gl, body)
    let bytes = 0
    for (
      let next = this.arrived[0];
      next && (!bytes || bytes + next.bytes <= HOUSE_WORK.bytesAtOnce);
      next = this.arrived[0]
    ) {
      this.arrived.shift()
      next.add(gl)
      bytes += next.bytes
    }
    if (this.arrived.length) this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tidy(gl: WebGL2RenderingContext, inSight: { tiles: number; parts: number }): void {
    for (const [key, tile] of oldestOf(this.tiles, inSight.tiles + HOUSE_WORK.spareTiles)) {
      dropBody(gl, tile)
      dropBody(gl, tile.foot)
      this.tiles.delete(key)
    }
    for (const [key, body] of oldestOf(this.parts, inSight.parts + HOUSE_WORK.spareParts)) {
      dropBody(gl, body)
      this.parts.delete(key)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask(key: string, square: MapSquare): Promise<void> {
    const { round } = this
    this.tiles.set(key, null)
    const made = await mapHouseTiles.load(square, () => this.wanted.get(key) ?? null)
    if (round !== this.round || this.tiles.get(key) !== null) return
    if (!made) return this.giveUp(this.tiles, key)
    const { across, base, parts } = made
    let feet: MapHouseBody | null = null
    this.arrived.push(
      { bytes: bytesOf(made.foot), add: (gl) => void (feet = bodyOf(gl, made.foot, HOUSE_FOOT)) },
      {
        bytes: bytesOf(made),
        add: (gl) => {
          if (!feet) return
          if (round !== this.round) return dropBody(gl, feet)
          const foot = { ...feet, parts: made.foot.parts }
          const body = bodyOf(gl, made, HOUSE_BODY)
          const cameAt = performance.now()
          this.tiles.set(key, { ...body, key, square, foot, across, base, parts, since: null, shadedAt: 0, cameAt })
        },
      },
    )
    this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private giveUp(from: Map<string, unknown>, key: string): void {
    from.delete(key)
    if (this.wanted.has(key)) this.failedAt.set(key, performance.now())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isResting(key: string): boolean {
    return performance.now() - (this.failedAt.get(key) ?? -HOUSE_WORK.retryMs) < HOUSE_WORK.retryMs
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askPart(tile: MapHouseReady, near: { part: number; level: number }): Promise<void> {
    const key = `${tile.key}/${near.part}/${near.level}`
    const { round } = this
    this.parts.set(key, null)
    const made = await mapHouseTiles.loadPart(tile.square, near, () => this.wanted.get(key) ?? null)
    if (round !== this.round || this.parts.get(key) !== null) return
    if (!made) return this.giveUp(this.parts, key)
    this.arrived.push({
      bytes: bytesOf(made),
      add: (gl) => {
        if (round === this.round) this.parts.set(key, bodyOf(gl, made, HOUSE_BODY))
      },
    })
    this.came()
  }
}
