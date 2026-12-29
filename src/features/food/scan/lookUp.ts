import { barcodes } from '@/contracts/barcodes'
import type { Food } from '@/contracts/foods'
import type { BarcodeFormat } from '@/domain/barcode'
import { ask } from '@/page/api/ask'

// A code that was read or typed.
interface ReadCode {
  raw: string
  format?: BarcodeFormat
}

// Offline: Open Food Facts could not be asked.
type Found = { kind: 'food'; food: Food } | { kind: 'missing'; isOffline: boolean }

// The phone's own foods, then Open Food Facts.
export async function lookUp({ raw, format }: ReadCode, signal: AbortSignal): Promise<Found> {
  const sent = {
    params: { code: raw.replace(/\s/g, '') },
    query: { format: format === 'unknown' ? undefined : format },
  }
  const answer = await ask(barcodes.get, sent, signal)
  if (answer.status === 'found') return { kind: 'food', food: answer.food }
  return { kind: 'missing', isOffline: answer.providerError !== null }
}
