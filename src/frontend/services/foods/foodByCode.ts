import type { BarcodeFormat } from '@/shared/enums/barcode'
import { barcodes } from '@/shared/schemas/foods/barcodes'
import type { Food } from '@/shared/schemas/foods/foods'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodByCode {
  food: Food | null
  isOffline: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function foodByCode(raw: string, format?: BarcodeFormat, signal?: AbortSignal): Promise<FoodByCode> {
  const sent = {
    params: { code: raw.replace(/\s/g, '') },
    query: { format: format === 'unknown' ? undefined : format },
  }
  const answer = await ask(barcodes.get, sent, signal)
  if (answer.status === 'found') return { food: answer.food, isOffline: false }
  return { food: null, isOffline: answer.providerError !== null }
}
