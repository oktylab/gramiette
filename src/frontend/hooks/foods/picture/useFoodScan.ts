import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import type { Food } from '@/shared/schemas/foods/foods'
import { productCode } from '@/shared/utils/barcode'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodScan {
  find: (code: string, format?: BarcodeFormat) => Promise<void>
  rearm: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodScan(onFood: (food: Food) => void): FoodScan {
  const { t } = useApp()
  const [rearm, setRearm] = useState(0)
  const isBusy = useRef(false)
  const { mutateAsync: findByCode } = useMutation(foodMutations.findByCode({ isQuiet: true }))

  function fail(text: string): void {
    noticeToasts.show(text, { bad: true })
    window.setTimeout(() => setRearm((times) => times + 1), 1500)
  }

  async function find(text: string, format?: BarcodeFormat): Promise<void> {
    const code = productCode(text, format)?.main
    if (isBusy.current || !code) return
    isBusy.current = true
    try {
      const { food } = await findByCode({ code, format })
      if (food) onFood(food)
      else fail(t('food.notInDatabase'))
    } catch (error) {
      fail(apiErrorText(error, t))
    } finally {
      isBusy.current = false
    }
  }

  return { find, rearm }
}
