import type { apiEngine } from '@/frontend/services/api/ApiEngine'
import type { PhoneBridge } from '@/frontend/services/phone/phoneBridge'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Detector {
  detect: (picture: CanvasImageSource) => Promise<{ rawValue: string; format: string }[]>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
declare global {
  interface Window {
    __appBack?: () => boolean
    __appBackMove?: (what: 'start' | 'move' | 'cancel', progress: number) => void
    __appOpened?: () => void
    __engineFetch?: typeof apiEngine.fetch
    Capacitor?: PhoneBridge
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
