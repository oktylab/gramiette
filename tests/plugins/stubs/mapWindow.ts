import { Window } from 'happy-dom'
import { onTestFinished, vi } from 'vitest'
import { stubElement } from './elements'
import { stubbedMapChip } from './mapChip'
import { type StubbedPen, stubbedPen } from './mapPen'
import { timersEndWithWindow } from './windowTimers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SCREEN = { width: 400, height: 800 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const GLOBALS = [
  'document',
  'navigator',
  'location',
  'localStorage',
  'Element',
  'HTMLElement',
  'HTMLCanvasElement',
  'HTMLImageElement',
  'Event',
  'MouseEvent',
  'CustomEvent',
  'DOMMatrix',
  'devicePixelRatio',
  'getComputedStyle',
  'matchMedia',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedMapWindow {
  pen: StubbedPen
  chip: { areas: unknown[] }
  place: { lat: number; lon: number; acc: number }
  frames: (count: number) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubMapWindow(): StubbedMapWindow {
  const window = new Window({ ...SCREEN, settings: { device: { prefersReducedMotion: 'no-preference' } } })
  vi.stubGlobal('window', window)
  timersEndWithWindow()
  vi.stubGlobal('self', window)
  for (const name of GLOBALS) vi.stubGlobal(name, Reflect.get(window, name))
  for (const [side, long] of [
    ['clientWidth', SCREEN.width],
    ['clientHeight', SCREEN.height],
  ] as const)
    stubElement(HTMLElement, side, {
      get(this: HTMLElement) {
        return this.isConnected ? long : 0
      },
    })
  const pen = stubbedPen()
  const chip: StubbedMapWindow['chip'] = { areas: [] }
  stubMapCanvas(pen, chip.areas)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = (): void => undefined
      disconnect = (): void => undefined
    },
  )
  const place: StubbedMapWindow['place'] = { lat: 48.85, lon: 2.35, acc: 5 }
  const geolocation = {
    watchPosition: (tell: (at: object) => void) => {
      tell({ coords: { latitude: place.lat, longitude: place.lon, accuracy: place.acc } })
      return 1
    },
    clearWatch: () => undefined,
  }
  Object.defineProperty(window.navigator, 'geolocation', { value: geolocation, configurable: true })
  onTestFinished(() => window.happyDOM.close())
  return { pen, chip, place, frames: stubFrames() }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubMapCanvas(pen: StubbedPen, areas: unknown[] = []): void {
  const chips = new WeakMap<object, WebGL2RenderingContext>()
  stubElement(HTMLCanvasElement, 'getContext', {
    value(this: HTMLCanvasElement, kind: string) {
      if (kind === '2d') return pen.context
      const chip = chips.get(this) ?? stubbedMapChip(this, areas)
      chips.set(this, chip)
      return chip
    },
  })
  class Quiet {
    addEventListener = (): void => undefined
    removeEventListener = (): void => undefined
    postMessage = (): void => undefined
    terminate = (): void => undefined
    getContext = (): CanvasRenderingContext2D => pen.context
  }
  class Path {
    rounds = 0
    isClosed = false
    moveTo = (): void => undefined
    lineTo = (): void => undefined
    quadraticCurveTo = (): void => undefined
    closePath = (): void => void (this.isClosed = true)
    ellipse = (): void => void this.rounds++
    arc = (): void => undefined
  }
  class Picture {
    readonly data: Uint8ClampedArray
    readonly width: number
    readonly height: number

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    constructor(data: Uint8ClampedArray, width: number, height: number) {
      this.data = data
      this.width = width
      this.height = height
    }
  }
  for (const name of ['Worker', 'OffscreenCanvas']) vi.stubGlobal(name, Quiet)
  for (const name of ['WebGL2RenderingContext', 'WebGLTexture']) vi.stubGlobal(name, class {})
  vi.stubGlobal('Path2D', Path)
  vi.stubGlobal('ImageData', Picture)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stubFrames(): StubbedMapWindow['frames'] {
  const asked = new Map<number, FrameRequestCallback>()
  let last = 0
  vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => {
    asked.set(++last, draw)
    return last
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void asked.delete(id))
  return async (count) => {
    for (let i = 0; i < count; i++) {
      const now = [...asked.values()]
      asked.clear()
      for (const draw of now) draw(performance.now())
      await new Promise((resolve) => setImmediate(resolve))
    }
  }
}
