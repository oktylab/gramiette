import type { BarcodeFormat } from '@/domain/barcode'
import type { CameraError } from './Camera'

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const

const PAUSE_MS = 120

export type OnCode = (code: string, format: BarcodeFormat) => void

export type StopReading = () => void

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function openStream(isFront: boolean): Promise<MediaStream | CameraError> {
  if (!window.isSecureContext) return 'insecure'
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: isFront ? 'user' : 'environment' }, width: { ideal: 1280 } },
      audio: false,
    })
  } catch (error) {
    const isRefused = error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name)
    return isRefused ? 'denied' : 'unavailable'
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function readCodes(video: HTMLVideoElement, stream: MediaStream, onCode: OnCode): Promise<StopReading> {
  const supported = (await window.BarcodeDetector?.getSupportedFormats?.().catch(() => [])) ?? []
  const formats = FORMATS.filter((format) => supported.includes(format))
  return formats.length ? readWithBrowser(video, formats, onCode) : readWithZxing(video, stream, onCode)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readWithBrowser(video: HTMLVideoElement, formats: string[], onCode: OnCode): StopReading {
  const detector = window.BarcodeDetector && new window.BarcodeDetector({ formats })
  let timer: number | undefined
  let isStopped = false

  async function look(): Promise<void> {
    const found = video.readyState >= video.HAVE_CURRENT_DATA ? await detector?.detect(video).catch(() => []) : []
    if (isStopped) return
    const code = found?.[0]
    if (code) onCode(code.rawValue, FORMATS.find((format) => format === code.format) ?? 'unknown')
    timer = window.setTimeout(() => void look(), PAUSE_MS)
  }

  void look()
  return () => {
    isStopped = true
    window.clearTimeout(timer)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readWithZxing(video: HTMLVideoElement, stream: MediaStream, onCode: OnCode): Promise<StopReading> {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat: Zxing, DecodeHintType }] = await Promise.all([
    import('@zxing/browser'),
    import('@zxing/library'),
  ])
  const names = new Map<number, BarcodeFormat>([
    [Zxing.EAN_13, 'ean_13'],
    [Zxing.EAN_8, 'ean_8'],
    [Zxing.UPC_A, 'upc_a'],
    [Zxing.UPC_E, 'upc_e'],
  ])
  const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [...names.keys()]]])
  const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: PAUSE_MS })
  const controls = await reader.decodeFromStream(stream, video, (result) => {
    if (result) onCode(result.getText(), names.get(result.getBarcodeFormat()) ?? 'unknown')
  })
  return () => controls.stop()
}
