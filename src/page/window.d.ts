import type { MarkMove } from '@/config/mark'
import type { engine } from './api/engine'
import type { Bridge } from './native/bridge'

interface Detector {
  detect: (picture: CanvasImageSource) => Promise<{ rawValue: string; format: string }[]>
}

declare global {
  interface Window {
    __appBack?: () => boolean
    __appBackMove?: (what: 'start' | 'move' | 'cancel', progress: number) => void
    __appOpened?: () => void
    __engineFetch?: typeof engine.fetch
    Capacitor?: Bridge
    __moveMark?: (host: HTMLElement, move?: MarkMove) => (() => void) | undefined
    BarcodeDetector?: {
      new (options: { formats: string[] }): Detector
      getSupportedFormats?: () => Promise<string[]>
    }
  }

  interface MediaTrackCapabilities {
    torch?: boolean
  }
  interface MediaTrackConstraintSet {
    torch?: boolean
  }
}
