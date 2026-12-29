import { groundOf } from './groundHeights'
import { lightOf } from './houseLight'
import { type Mesh, meshOf } from './houseMesh'
import { housesOf } from './houses'
import { metresAcross, type Square, tileUrl } from './square'
import { tileStore } from './tileStore'

export interface HouseOrder {
  id: number
  square: Square
  /** the address of the tiles with the houses */
  ways: string
}

export interface HouseTile extends Mesh {
  light: Uint8Array
  /** metres that the tile is wide */
  across: number
}

export interface HouseAnswer {
  id: number
  /** null when it could not be loaded */
  tile: HouseTile | null
}

async function make({ square, ways }: HouseOrder): Promise<HouseTile> {
  const [bytes, groundAt] = await Promise.all([tileStore.load(tileUrl(ways, square)), groundOf(square)])
  const houses = housesOf(bytes)
  const across = metresAcross(square)
  return { ...meshOf(houses, { across, groundAt }), light: lightOf(houses, across), across }
}

addEventListener('message', ({ data }: MessageEvent<HouseOrder>) => {
  make(data).then(
    (tile) => {
      const answer: HouseAnswer = { id: data.id, tile }
      postMessage(answer, { transfer: [tile.corners, tile.order.buffer, tile.light.buffer] })
    },
    () => {
      const answer: HouseAnswer = { id: data.id, tile: null }
      postMessage(answer)
    },
  )
})
