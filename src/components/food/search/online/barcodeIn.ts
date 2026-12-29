import { productCode } from '@/domain/barcode'

// Digits typed into a search are a barcode. Null for words, and for digits that are none.
export function barcodeIn(text: string): string | null {
  return /^[\d\s]{8,}$/.test(text) ? (productCode(text)?.main ?? null) : null
}
