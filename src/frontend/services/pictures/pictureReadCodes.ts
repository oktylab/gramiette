import { type BarcodeFormat, SCANNED_FORMATS } from '@/shared/enums/barcode'
import { PICTURE_SCAN } from '@/frontend/config/pictureScan'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type PictureOnCode = (code: string, format: BarcodeFormat) => void

export type PictureStopReading = () => void

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function pictureReadCodes(
  video: HTMLVideoElement,
  stream: MediaStream,
  onCode: PictureOnCode,
): Promise<PictureStopReading> {
  const supported = (await window.BarcodeDetector?.getSupportedFormats?.().catch(() => [])) ?? []
  const formats = SCANNED_FORMATS.filter((format) => supported.includes(format))
  return formats.length ? readWithBrowser(video, formats, onCode) : readWithZxing(video, stream, onCode)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readWithBrowser(video: HTMLVideoElement, formats: string[], onCode: PictureOnCode): PictureStopReading {
  const detector = window.BarcodeDetector && new window.BarcodeDetector({ formats })
  let timer: number | undefined
  let isStopped = false

  async function look(): Promise<void> {
    const found = video.readyState >= video.HAVE_CURRENT_DATA ? await detector?.detect(video).catch(() => []) : []
    if (isStopped) return
    const code = found?.[0]
    if (code) onCode(code.rawValue, SCANNED_FORMATS.find((format) => format === code.format) ?? 'unknown')
    timer = window.setTimeout(() => void look(), PICTURE_SCAN.pauseMs)
  }

  void look()
  return () => {
    isStopped = true
    window.clearTimeout(timer)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readWithZxing(
  video: HTMLVideoElement,
  stream: MediaStream,
  onCode: PictureOnCode,
): Promise<PictureStopReading> {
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
  const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: PICTURE_SCAN.pauseMs })
  const controls = await reader.decodeFromStream(stream, video, (result) => {
    if (result) onCode(result.getText(), names.get(result.getBarcodeFormat()) ?? 'unknown')
  })
  return () => controls.stop()
}
