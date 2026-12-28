import { barcodes } from '@/contracts/barcodes'
import type { Food } from '@/contracts/foods'
import { type Supplement, supplements } from '@/contracts/supplements'
import type { BarcodeFormat } from '@/domain/barcode'
import { ask } from '@/page/api/ask'

// A code that was read or typed, with its full form.
export interface ReadCode {
  raw: string
  code: string
  format?: BarcodeFormat
}

type Found =
  | { kind: 'food'; food: Food }
  | {
      kind: 'missing'
      supplement: Supplement | null
      /** Open Food Facts could not be asked */
      isOffline: boolean
    }

// The phone's own foods, then Open Food Facts, then the supplements.
export async function lookUp({ raw, code, format }: ReadCode, signal: AbortSignal): Promise<Found> {
  const sent = {
    params: { code: raw.replace(/\s/g, '') },
    query: { format: format === 'unknown' ? undefined : format },
  }
  const answer = await ask(barcodes.get, sent, signal)
  if (answer.status === 'found') return { kind: 'food', food: answer.food }
  const supplement = await ask(supplements.byBarcode, { params: { code } }).then(
    (known) => known.supplement,
    () => null,
  )
  return { kind: 'missing', supplement, isOffline: answer.providerError !== null }
}
