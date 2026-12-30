import type { BarcodeFormat } from '@/domain/barcode'
import { callNative } from './native'

// What the plugin calls the four codes on packages of food.
const FORMATS = { EAN_13: 'ean_13', EAN_8: 'ean_8', UPC_A: 'upc_a', UPC_E: 'upc_e' } as const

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
// The first code the scanner of the Android app reads, or null; 'type' when the person would rather type it, which is
// offered where that button has a label. The other two labels are for a screen reader.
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
