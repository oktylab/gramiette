import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import type { Food } from '@/shared/schemas/foods/foods'
import { UiRow, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodCodeRowProps {
  code: string
  onFood: (food: Food) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodCodeRow({ code, onFood }: FoodCodeRowProps): ReactElement {
  const { t } = useApp()
  const { mutate: find, isPending: isBusy } = useMutation({
    ...foodMutations.findByCode(),
    onSuccess: ({ food }) => (food ? onFood(food) : noticeToasts.show(t('food.notInDatabase'), { bad: true })),
  })

  return (
    <UiPanel>
      <UiRow
        icon="barcode"
        title={<span className="tabular-nums">{code}</span>}
        value={isBusy ? t('food.reading') : undefined}
        hasChevron
        onClick={isBusy ? undefined : () => find({ code })}
      />
    </UiPanel>
  )
}
