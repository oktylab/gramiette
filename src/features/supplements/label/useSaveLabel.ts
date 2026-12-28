import { useRouter } from 'next/navigation'
import { type Supplement, type SupplementInput, supplements } from '@/contracts/supplements'
import type { T } from '@/i18n'
import { ApiError } from '@/page/api/ApiError'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'

export interface SaveLabel {
  isBusy: boolean
  /** then opens the page of the product */
  save: (body: SupplementInput) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `id`: the product that changes, null for a new one.
export function useSaveLabel(id: string | null): SaveLabel {
  const { t } = useApp()
  const router = useRouter()
  const { saving, save } = useSave()
  return {
    isBusy: saving,
    save: (body) =>
      save(async () => {
        const supplement = await send(id, body, t)
        router.replace(`/supplements?product=${supplement.id}`)
        invalidate(supplements)
      }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function send(id: string | null, body: SupplementInput, t: T): Promise<Supplement> {
  try {
    const work = id ? ask(supplements.update, { params: { id }, body }) : ask(supplements.save, { body })
    return (await work).supplement
  } catch (error) {
    const isWrongCode = error instanceof ApiError && error.code === 'invalid_barcode'
    throw isWrongCode ? new Error(t('supplements.badCode')) : error
  }
}
