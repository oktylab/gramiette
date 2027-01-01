import { describe, expect } from 'vitest'
import { MapWay } from '@/frontend/services/map/canvas/MapWay'
import { fine } from '../../../../plugins/builders/fine'
import { stubMapFolder } from '../../../../plugins/stubs/mapFolder'
import { it } from './MapWay.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the houses on the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are looked for from the zoom that is set, also from the farthest one', async ({ screen, open }) => {
    const { canvas } = await open(MapWay, { fine: fine({ houseFrom: 13 }) })
    const { asked } = stubMapFolder()
    for (const [zoom, isNear] of [
      [12.9, false],
      [13, true],
      [13.3, true],
      [13.6, true],
      [15, true],
    ] as const) {
      asked.length = 0
      canvas.jumpTo({ center: [2.35 + zoom, 48.85], zoom })
      await screen.frames(5)
      expect
        .soft(
          asked.some((name) => name.startsWith('houses-')),
          `zoom ${zoom}`,
        )
        .toBe(isNear)
    }
  })
})
