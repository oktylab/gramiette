import type { MarkMove } from '@/config/markMoves'
import type { engine } from './api/engine'
import type { Bridge } from './native/native'

interface Detector {
  detect: (picture: CanvasImageSource) => Promise<{ rawValue: string; format: string }[]>
}

declare global {
  // What MainActivity.java and tooling/look call on the page, and what Capacitor puts there.
  interface Window {
    __appBack?: () => boolean
    __appBackMove?: (what: 'start' | 'move' | 'cancel', progress: number) => void
    __appOpened?: () => void
    __engineFetch?: typeof engine.fetch
    Capacitor?: Bridge
    /** a script of the page itself; answers what ends it, or nothing where it stands still */
    __moveMark?: (host: HTMLElement, move?: MarkMove) => (() => void) | undefined
    /** Chrome on Android and Safari 17 have it; the DOM types do not know it */
    BarcodeDetector?: {
      new (options: { formats: string[] }): Detector
      getSupportedFormats?: () => Promise<string[]>
    }
  }

  // The lamp of the camera, which only Chrome knows.
  interface MediaTrackCapabilities {
    torch?: boolean
  }
  interface MediaTrackConstraintSet {
    torch?: boolean
  }
}
