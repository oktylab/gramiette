import type { T } from '@/i18n'
import { ApiError } from '@/page/api/ApiError'
import { type DoChange, useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A change the finger feels when it fails, there and on the way back.
export function useFeltChange(): DoChange {
  const { t } = useApp()
  const change = useChange()
  return ({ work, undo, ...said }) => change({ ...said, work: felt(work, t), undo: undo && felt(undo, t) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function felt<Given extends unknown[], Answer>(
  work: (...given: Given) => Promise<Answer>,
  t: T,
): (...given: Given) => Promise<Answer> {
  return async (...given) => {
    try {
      return await work(...given)
    } catch (error) {
      haptic('failed')
      throw error instanceof ApiError && error.code === 'already_taken' ? new Error(t('supplements.already')) : error
    }
  }
}
