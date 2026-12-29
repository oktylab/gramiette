import { z } from 'zod'
import { ApiError } from '@/page/api/ApiError'

const Taken = z.object({ foodId: z.string().optional() })

// null: it went wrong for another reason than the barcode.
export function takenBy(error: unknown): string | undefined | null {
  if (!(error instanceof ApiError) || error.code !== 'barcode_exists') return null
  return Taken.catch({}).parse(error.details).foodId
}
