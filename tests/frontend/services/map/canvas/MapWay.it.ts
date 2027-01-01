import { Map as Canvas } from 'maplibre-gl'
import { onTestFinished, vi } from 'vitest'
import type { MapHandState, MapView } from '@/frontend/schemas/map/mapView'
import type { MapWay } from '@/frontend/services/map/canvas/MapWay'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'
import { it as base } from '../../../../plugins/it'
import { mapView } from '../../../../plugins/builders/mapViews'
import { stubMapWindow } from '../../../../plugins/stubs/mapWindow'
import { network } from '../../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('screen', () => {
    network({ '': () => new Response(null, { status: 204 }) })
    return stubMapWindow()
  })
  .extend('open', ({ screen }) => async (Way: typeof MapWay, over: Partial<MapView> = {}, acc = 5) => {
    screen.place.acc = acc
    Object.assign(recorderWhereabouts, { known: null, leave: null, watching: 0 })
    if (over.isLive) vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    if (over.isLive && !over.again) onTestFinished(recorderWhereabouts.watch())
    const box = document.body.appendChild(document.createElement('div'))
    let hand: MapHandState = 'off'
    const news = { moved: (next: MapHandState) => void (hand = next), pinned: () => undefined }
    const way = new Way(box, mapView(over), news)
    onTestFinished(() => way.remove())
    const canvas: unknown = Reflect.get(way, 'canvas')
    if (!(canvas instanceof Canvas)) throw new Error('the map holds no canvas')
    await screen.frames(12)
    return {
      way,
      canvas,
      show: async (next: Partial<MapView>) => {
        way.show(mapView({ ...over, ...next }))
        await screen.frames(12)
      },
      goOn: () => way.goOn(mapView(over), news),
      leave: () => {
        way.rest()
        box.remove()
      },
      hand: () => hand,
    }
  })
