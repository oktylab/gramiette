import type { BarcodeFormat } from '@/domain/barcode'
import { callNative } from './bridge'

const FORMATS = { EAN_13: 'ean_13', EAN_8: 'ean_8', UPC_A: 'upc_a', UPC_E: 'upc_e' } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function photoNative(labels: { light: string; turn: string; shutter: string }): Promise<Blob> {
  const { data } = await callNative<{ data: string }>('BarcodeScanner', 'photo', { labels })
  const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0))
  return new Blob([bytes], { type: 'image/jpeg' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fromNativeFormat(format = ''): BarcodeFormat {
  const known: Partial<Record<string, BarcodeFormat>> = FORMATS
  return known[format.toUpperCase()] ?? 'unknown'
}

export const scanCancelled = (error: unknown): boolean =>
  /cancel/i.test(error instanceof Error ? error.message : String(error))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function scanNative(labels: {
  light: string
  turn: string
  type?: string
}): Promise<{ code: string; format: BarcodeFormat } | 'type' | null> {
  const { barcodes = [], wantsToType } = await callNative<{
    barcodes?: { rawValue?: string; format?: string }[]
    wantsToType?: boolean
  }>('BarcodeScanner', 'scan', { formats: Object.keys(FORMATS), labels })
  if (wantsToType) return 'type'
  const found = barcodes.find(({ rawValue }) => rawValue)
  return found?.rawValue ? { code: found.rawValue, format: fromNativeFormat(found.format) } : null
}
