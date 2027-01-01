import type { CustomTerrainRenderInput, Map as Canvas } from 'maplibre-gl'
import { assert, describe, expect } from 'vitest'
import { MapWay } from '@/frontend/services/map/canvas/MapWay'
import { it as base } from './MapWay.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'pinned',
    'maplibre-gl changed something src/frontend/services/map leans on: keep the version, or change that file:',
  )
  .extend(
    'redrawn',
    ({ screen }) =>
      async (canvas: Canvas, change: () => void): Promise<CustomTerrainRenderInput[]> => {
        await screen.frames(5)
        const layer = canvas.getLayer('house-shade')
        const shade: unknown = layer && Reflect.get(layer, 'implementation')
        if (typeof shade !== 'object' || !shade) throw new Error('maplibre-gl holds no layer of ours')
        const drawn: CustomTerrainRenderInput[] = []
        Reflect.set(shade, 'renderToTerrainTile', (_chip: unknown, tile: CustomTerrainRenderInput) => drawn.push(tile))
        change()
        await screen.frames(5)
        Reflect.deleteProperty(shade, 'renderToTerrainTile')
        return drawn
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('maplibre-gl, where it promises nothing', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks triggerRepaint for every picture, so a closed map draws none', async ({ screen, open, pinned }) => {
    const map = await open(MapWay)
    let pictures = 0
    map.canvas.on('render', () => void pictures++)
    map.leave()
    await screen.frames(3)
    pictures = 0
    map.canvas.jumpTo({ zoom: 12 })
    map.canvas.setPaintProperty('ground', 'background-color', '#000')
    await screen.frames(5)
    expect(pictures, `${pinned} MapCanvasRest.ts closes a map by replacing triggerRepaint`).toBe(0)
    map.goOn()
    await screen.frames(5)
    expect(pictures, `${pinned} MapCanvasRest.ts opens it by taking its own triggerRepaint away`).toBeGreaterThan(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws the raised ground as sharp as it is told', async ({ open, redrawn, pinned }) => {
    const { canvas, show } = await open(MapWay, { is3d: false })
    canvas.addSource('heights', { type: 'raster-dem', tiles: ['https://heights/{z}/{x}/{y}'] })
    canvas.setTerrain({ source: 'heights' })
    const { terrain, painter } = canvas
    const rttSize: unknown = Reflect.get(painter.renderToTexture, 'rttSize')
    const untouched = {
      'terrain.qualityFactor': terrain.qualityFactor,
      'terrain.meshSize': terrain.meshSize,
      'terrain.tileManager.tileSize': terrain.tileManager.tileSize,
      'painter.renderToTexture.rttSize': rttSize,
    }
    for (const [name, value] of Object.entries(untouched))
      expect.soft(value, `${pinned} mapSharpness.ts sets ${name}`).toBeTypeOf('number')
    await show({ is3d: true })
    const [tile] = await redrawn(canvas, () => canvas.jumpTo({ zoom: 15 }))
    expect(tile?.width, `${pinned} mapSharpness.ts sets how many dots a piece of ground has`).toBe(3 * 512)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws one piece of ground again, or all, when it is told to', async ({ open, redrawn, pinned }) => {
    const { canvas } = await open(MapWay)
    await redrawn(canvas, () => canvas.jumpTo({ zoom: 15 }))
    expect(await redrawn(canvas, () => canvas.triggerRepaint()), 'nothing without a reason').toHaveLength(0)
    const { terrain, painter } = canvas
    const has = (owner: object, name: string): void =>
      expect(Reflect.get(owner, name), `${pinned} src/frontend/services/map calls ${name}`).toBeTypeOf('function')
    has(terrain.tileManager, 'getRenderableTiles')
    const pieces = terrain.tileManager.getRenderableTiles()
    const [piece] = pieces
    assert(piece)
    has(piece, 'releaseRTT')
    const shade = canvas.getLayer('house-shade')
    expect(pieces.length).toBeGreaterThan(1)
    const one = await redrawn(canvas, () => {
      piece.releaseRTT(painter)
      canvas.triggerRepaint()
    })
    expect(
      one.map(({ tileID }) => tileID.canonical),
      `${pinned} MapHouseShade.ts redraws a piece by releaseRTT`,
    ).toEqual([piece.tileID.canonical])
    const all = await redrawn(canvas, () => {
      const own: unknown = shade && Reflect.get(shade, 'implementation')
      if (typeof own === 'object' && own) Object.assign(own, { terrainTileRevision: 1000 })
      canvas.triggerRepaint()
    })
    expect(all, `${pinned} MapHouseShade.ts redraws all by terrainTileRevision`).toHaveLength(pieces.length)
    has(terrain.tileManager, 'releaseAllRTT')
    const released = await redrawn(canvas, () => {
      terrain.tileManager.releaseAllRTT()
      canvas.triggerRepaint()
    })
    expect(released, `${pinned} MapWay.ts lets go of the ground by releaseAllRTT`).toHaveLength(pieces.length)
  })
})
