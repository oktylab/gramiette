import { describe, expect, vi } from 'vitest'
import { MapHouseStock } from '@/frontend/services/map/houses/MapHouseStock'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import type { MapSquare } from '@/frontend/utils/map/mapSquare'
import { houseWalls } from '../../../../plugins/builders/houseShapes'
import { mapAt } from '../../../../plugins/builders/mapPlaces'
import { it as base } from '../../../../plugins/it/mapHouses'
import { stubbedMapChip } from '../../../../plugins/stubs/mapChip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('stock', ({ worker: _worker }) => {
  const stock = new MapHouseStock(() => undefined)
  const chip = stubbedMapChip()
  const picture = async (square: MapSquare, i: number): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 2 * i))
    stock.take(chip)
    stock.tile(square)
  }
  const drawn = async (square: MapSquare): Promise<number> => {
    await Promise.all(Array.from({ length: 20 }, (_, i) => picture(square, i)))
    return stock.all.length
  }
  return { drawn, askAgain: () => stock.askAgain() }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the houses that are held for the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('go with the map of their place, and come back with it', async ({ phone, kept, stock }) => {
    const nairobi = mapAt(-1.29, 36.82)
    phone.keep(nairobi)
    const square = await kept([{ rings: [houseWalls(1000, 2000, 60)] }], {
      square: { z: 14, x: 4 * nairobi.x + 1, y: 4 * nairobi.y + 1 },
    })
    expect(await stock.drawn(square)).toBe(1)
    const undo = mapOffline.remove(nairobi.id)
    stock.askAgain()
    expect(await stock.drawn(square), 'deleted').toBe(0)
    undo()
    stock.askAgain()
    expect(await stock.drawn(square), 'taken back').toBe(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('come later when what builds them has broken', async ({ worker, kept, stock }) => {
    vi.spyOn(console, 'error').mockReturnValue(undefined)
    const square = await kept([{ rings: [houseWalls(1000, 2000, 60)] }])
    worker.isBroken = true
    expect(await stock.drawn(square)).toBe(0)
    expect(worker.begun, 'and it is not begun again with every picture').toBe(1)
    worker.isBroken = false
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 5000)
    expect(await stock.drawn(square)).toBe(1)
  })
})
