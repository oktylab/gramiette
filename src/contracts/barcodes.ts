import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { Food } from './foods'

export const BarcodeAnswer = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('found'),
    /** local: it was on the phone already */
    origin: z.enum(['local', 'provider']),
    provider: z.string().nullable(),
    food: Food,
  }),
  z.object({
    status: z.literal('not_found'),
    /** the code in its full form */
    barcode: z.string(),
    /** why Open Food Facts could not be asked, null when it does not know the code */
    providerError: z.string().nullable(),
  }),
])
export type BarcodeAnswer = z.infer<typeof BarcodeAnswer>

export const barcodes = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/barcode/[code]',
    params: z.object({ code: z.string() }),
    query: z.object({ format: z.enum(['ean_13', 'ean_8', 'upc_a', 'upc_e', 'unknown']).optional() }),
    answer: BarcodeAnswer,
    errors: ['invalid_input', 'invalid_barcode'],
  }),
}
