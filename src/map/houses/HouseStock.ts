import { houseTiles } from '@/map/houses/mesh/HouseTiles'
import type { Part } from '@/map/houses/mesh/MeshPile'
import { WRITTEN } from '@/map/houses/mesh/written'
import { FOOT } from '@/map/houses/shade/footShade'
import type { Square } from '@/page/atlas/tiles/square'
import { type Body, bodyOf, bytesOf, drop, oldestOf, type Written } from './houseBody'

const SPARE_TILES = 12

const SPARE_PARTS = 120

const AT_ONCE = 3_000_000

const TILES_FIRST = 1_000_000

const RETRY_MS = 4000

const AS_HOUSE: Written = {
  numbers: WRITTEN.numbers,
  parts: [
    { size: 4, isSmall: false, from: 0 },
    { size: 4, isSmall: true, from: 8 },
    { size: 2, isSmall: false, from: 12 },
  ],
}

const AS_FOOT: Written = {
  numbers: FOOT.numbers,
  parts: [
    { size: 2, isSmall: false, from: 0 },
    { size: 4, isSmall: true, from: 4 },
    { size: 2, isSmall: false, from: 8 },
  ],
}

interface Arrival {
  bytes: number
  add: (gl: WebGL2RenderingContext) => void
}

export interface Ready extends Body {
  key: string
  square: Square
  foot: Body & { parts: { first: number; count: number }[] }
  across: number
  base: number
  parts: Part[]
  since: number | null
  shadedAt: number
  cameAt: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HouseStock {
  private readonly came: () => void
  private readonly arrived: Arrival[] = []
  private wanted = new Map<string, number>()
  private readonly tiles = new Map<string, Ready | null>()
  private readonly parts = new Map<string, Body | null>()
  private readonly failedAt = new Map<string, number>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(came: () => void) {
    this.came = came
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get all(): Ready[] {
    return [...this.tiles.values()].filter((tile) => tile !== null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  forget(): void {
    this.tiles.clear()
    this.parts.clear()
    this.arrived.length = 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  askAgain(): void {
    this.failedAt.clear()
    this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tile(square: Square): Ready | null {
    const key = `${square.x}/${square.y}`
    const tile = this.tiles.get(key)
    if (!tile) this.wanted.set(key, this.wanted.size - TILES_FIRST)
    if (tile === undefined && !this.isResting(key)) void this.ask(key, square)
    if (!tile) return null
    this.tiles.delete(key)
    this.tiles.set(key, tile)
    return tile
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  part(tile: Ready, part: number, level: number, far = 0): Body | null {
    for (let finer = level; finer > 0; finer--) {
      const key = `${tile.key}/${part}/${finer}`
      const body = this.parts.get(key)
      if (!body && finer === level) this.wanted.set(key, far)
      if (body === undefined && finer === level) void this.askPart(tile, { part, level })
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
    let bytes = 0
    for (let next = this.arrived[0]; next && (!bytes || bytes + next.bytes <= AT_ONCE); next = this.arrived[0]) {
      this.arrived.shift()
      next.add(gl)
      bytes += next.bytes
    }
    if (this.arrived.length) this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tidy(gl: WebGL2RenderingContext, inSight: { tiles: number; parts: number }): void {
    for (const [key, tile] of oldestOf(this.tiles, inSight.tiles + SPARE_TILES)) {
      drop(gl, tile)
      drop(gl, tile.foot)
      this.tiles.delete(key)
    }
    for (const [key, body] of oldestOf(this.parts, inSight.parts + SPARE_PARTS)) {
      drop(gl, body)
      this.parts.delete(key)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask(key: string, square: Square): Promise<void> {
    this.tiles.set(key, null)
    const made = await houseTiles.load(square, () => this.wanted.get(key) ?? null)
    if (this.tiles.get(key) !== null) return
    if (!made) return this.giveUp(key)
    const { across, base, parts } = made
    let feet: Body | null = null
    this.arrived.push(
      { bytes: bytesOf(made.foot), add: (gl) => void (feet = bodyOf(gl, made.foot, AS_FOOT)) },
      {
        bytes: bytesOf(made),
        add: (gl) => {
          if (!feet) return
          const foot = { ...feet, parts: made.foot.parts }
          const body = bodyOf(gl, made, AS_HOUSE)
          const cameAt = performance.now()
          this.tiles.set(key, { ...body, key, square, foot, across, base, parts, since: null, shadedAt: 0, cameAt })
        },
      },
    )
    this.came()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private giveUp(key: string): void {
    this.tiles.delete(key)
    if (this.wanted.has(key)) this.failedAt.set(key, performance.now())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isResting(key: string): boolean {
    return performance.now() - (this.failedAt.get(key) ?? -RETRY_MS) < RETRY_MS
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async askPart(tile: Ready, near: { part: number; level: number }): Promise<void> {
    const key = `${tile.key}/${near.part}/${near.level}`
    this.parts.set(key, null)
    const made = await houseTiles.loadPart(tile.square, near, () => this.wanted.get(key) ?? null)
    if (this.parts.get(key) !== null) return
    if (!made) return void this.parts.delete(key)
    this.arrived.push({
      bytes: bytesOf(made),
      add: (gl) => void this.parts.set(key, bodyOf(gl, made, AS_HOUSE)),
    })
    this.came()
  }
}
