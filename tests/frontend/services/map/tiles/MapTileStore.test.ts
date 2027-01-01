import { describe, expect, vi } from 'vitest'
import type { MapSquare } from '@/frontend/utils/map/mapSquare'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import { packOf } from '../../../../plugins/builders/mapPlaces'
import { mapTile } from '../../../../plugins/builders/mapTiles'
import { it as base } from '../../../../plugins/it/phoneMaps'
import { network } from '../../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('over', ({ quito }) => (z: number, beside = 0): MapSquare => ({
    z,
    x: Math.floor(quito.x * 2 ** (z - 12)) + beside,
    y: Math.floor(quito.y * 2 ** (z - 12)),
  }))
  .extend('housesOf', () => ({ x, y }: MapSquare): Parameters<typeof mapTile>[0][string] => [
    {
      rings: [
        [
          [x % 4096, 0],
          [4096, 0],
          [4096, y % 4096],
        ],
      ],
      high: x + y,
    },
  ])
  .extend(
    'loaded',
    () =>
      async (...[source, square]: Parameters<typeof mapTileStore.load>) =>
        new Uint8Array(await mapTileStore.load(source, square)),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the files of a downloaded map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('give back every tile as it came, but for what is never drawn', async ({
    phone,
    download,
    quito,
    over,
    housesOf,
    loaded,
  }) => {
    const sea = over(14, 1)
    network({
      '/planet': { body: { tiles: ['https://tiles/ways/{z}/{x}/{y}'] } },
      '': ({ url }) => {
        const [z = 0, x = 0, y = 0] = [...url.matchAll(/\d+/g)].map(Number)
        if (!url.includes('/ways/')) return new Response(Uint8Array.of(z, x % 256, y % 256))
        if (z === sea.z && x === sea.x && y === sea.y) return new Response(null, { status: 204 })
        return new Response(mapTile({ poi: housesOf({ z, x, y }), building: housesOf({ z, x, y }) }))
      },
    })
    download(quito)
    await vi.waitFor(() => expect(mapOffline.now().maps).toMatchObject([{ isWhole: true }]), 20_000)

    for (const square of [over(10), over(11), over(12), over(13), over(13, 1), over(14), over(14, 3)])
      expect
        .soft(await loaded('ways', square), `streets of zoom ${square.z}`)
        .toEqual(mapTile({ building: housesOf(square) }))
    for (const square of [over(10), over(11), over(12)])
      expect
        .soft(await loaded('ground', square), `hills of zoom ${square.z}`)
        .toEqual(Uint8Array.of(square.z, square.x % 256, square.y % 256))
    expect(await loaded('ways', sea), 'where the map has nothing').toHaveLength(0)
    await expect(loaded('ways', over(14, 4000)), 'where nothing was downloaded').rejects.toThrow('not downloaded')

    const other = over(12, 1)
    phone.files.set(packOf('ground', other), Uint8Array.of(0, 0, 0, 200, 1, 2, 3))
    await expect(loaded('ground', other), 'a damaged file').rejects.toThrow('not downloaded')
  })
})
