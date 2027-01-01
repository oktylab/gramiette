import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { BARCODE_FORMATS } from '@/shared/enums/barcode'
import { Food } from './foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const BarcodeAnswer = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('found'),
    origin: z.enum(['local', 'provider']),
    provider: z.string().nullable(),
    food: Food,
  }),
  z.object({
    status: z.literal('not_found'),
    barcode: z.string(),
    providerError: z.string().nullable(),
  }),
])

export type BarcodeAnswer = z.infer<typeof BarcodeAnswer>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const barcodes = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/barcodes/[code]',
    params: z.object({ code: z.string() }),
    query: z.object({ format: z.enum(BARCODE_FORMATS).optional() }),
    answer: BarcodeAnswer,
    errors: ['invalid_input', 'invalid_barcode'],
  }),
}
