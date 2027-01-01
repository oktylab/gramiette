import { describe, expect, vi } from 'vitest'
import type { MapView } from '@/frontend/schemas/map/mapView'
import { MapWay } from '@/frontend/services/map/canvas/MapWay'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { fine } from '../../../../plugins/builders/fine'
import { mapAt } from '../../../../plugins/builders/mapPlaces'
import { unsurePart } from '../../../../plugins/builders/mapViews'
import { it } from './MapWay.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows where a way is unsure, flat, raised and flat again', async ({ screen, open }) => {
    const map = await open(MapWay, { is3d: false })
    expect(screen.pen.areas, 'flat from the start').toBeGreaterThan(0)
    await map.show({ is3d: true })
    screen.pen.areas = 0
    await screen.frames(5)
    expect(screen.pen.areas, 'raised it lies around the houses, drawn by the graphics chip').toBe(0)
    await map.show({ is3d: false })
    expect(screen.pen.areas, 'flat again').toBeGreaterThan(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws nothing after it is left, also where the phone is not sure of its place', async ({ screen, open }) => {
    const map = await open(MapWay, { is3d: false, isLive: true, parts: [] }, 60)
    screen.pen.pictures = 0
    await screen.frames(10)
    expect(screen.pen.pictures, 'the dot blinks while somebody looks').toBeGreaterThan(5)
    map.leave()
    await screen.frames(1)
    screen.pen.pictures = 0
    await screen.frames(30)
    expect(screen.pen.pictures).toBe(0)
    map.goOn()
    await screen.frames(10)
    expect(screen.pen.pictures, 'and blinks again for whoever comes back').toBeGreaterThan(5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows a place nobody heard for a while as an old one, before a start and in a recording', async ({
    screen,
    open,
  }) => {
    const areas = async (): Promise<number> => {
      await screen.frames(3)
      screen.pen.areas = 0
      await screen.frames(5)
      return screen.pen.areas
    }
    const nothing = { isSettling: false, places: [], doubts: [], tail: [] }
    const over = { is3d: false, isLive: true, parts: [] }
    const map = await open(MapWay, over, 60)
    expect(await areas(), 'how far off it is, as it was just heard').toBeGreaterThan(0)
    await map.show({ unsure: { ...nothing, acc: null } })
    expect(await areas(), 'a recording that heard nothing').toBe(0)
    await map.show({ unsure: { ...nothing, acc: 60, isSettling: true } })
    expect(await areas(), 'a recording that heard it').toBeGreaterThan(0)
    await map.show({})
    expect(await areas()).toBeGreaterThan(0)
    vi.advanceTimersByTime(16_000)
    expect(await areas(), 'sixteen seconds later').toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looks as before when the phone has taken its graphics away and given them back', async ({ screen, open }) => {
    vi.spyOn(console, 'warn').mockReturnValue(undefined)
    const map = await open(MapWay)
    const before = map.canvas.getLayersOrder()
    expect(before).toContain('houses')
    const pictures = { given: 0, drawnWith: new Set<number>() }
    const madeIn = new WeakMap<object, number>()
    Object.assign(map.canvas.painter.context.gl, {
      createTexture: () => {
        const picture = {}
        madeIn.set(picture, pictures.given)
        return picture
      },
      bindTexture: (_: unknown, picture: object | null) => picture && pictures.drawnWith.add(madeIn.get(picture) ?? 0),
    })
    for (const time of ['once', 'twice']) {
      map.canvas.getCanvas().dispatchEvent(new Event('webglcontextlost'))
      pictures.given++
      pictures.drawnWith.clear()
      await screen.frames(3)
      await map.show({
        fine: fine({ relief: 1.5, tilt: 30, areaMelt: 20 }),
        marks: [{ is: 'start', place: { lat: 48.85, lon: 2.35 }, id: 0, text: '10:04', took: 0 }],
      })
      mapPicked.shown.tell(mapAt(48.85, 2.35))
      map.canvas.getCanvas().dispatchEvent(new Event('webglcontextrestored'))
      await screen.frames(12)
      expect.soft(map.canvas.getLayersOrder(), time).toEqual(before)
      expect.soft([...pictures.drawnWith], 'nothing the phone has taken away is drawn with').toEqual([pictures.given])
      expect.soft(map.canvas.getTerrain()?.exaggeration, 'as it was set meanwhile').toBe(1.5)
      mapPicked.shown.tell(null)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows a way over the date line as close as any other', async ({ screen, open }) => {
    const at = (lon: number): Partial<MapView> => {
      const places = unsurePart().places.map((_, i) => ({ lat: -16.8, lon: ((lon + i / 1e5 + 540) % 360) - 180 }))
      const track = { lat: places.map(({ lat }) => lat), lon: places.map((place) => place.lon) }
      return { is3d: false, track, parts: [{ ...unsurePart(), places }] }
    }
    const usual = await open(MapWay, at(100))
    usual.goOn()
    await screen.frames(5)
    expect(usual.canvas.getZoom()).toBeGreaterThan(15)
    screen.pen.areas = 0
    const { canvas, goOn } = await open(MapWay, at(179.9997))
    goOn()
    await screen.frames(5)
    expect(canvas.getZoom()).toBeCloseTo(usual.canvas.getZoom(), 1)
    expect(Math.abs(canvas.getCenter().wrap().lng)).toBeCloseTo(180, 3)
    expect(screen.pen.areas, 'the unsure area').toBeGreaterThan(0)
  })
})
