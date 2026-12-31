'use client'

import type { ReactElement } from 'react'
import { FoodEditor } from '@/frontend/components/foods/editor/FoodEditor'
import { FoodStartedEditor } from '@/frontend/components/foods/editor/FoodStartedEditor'
import { UiHeader, UiWaiting } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { emptyDraft } from '@/frontend/utils/foods/foodDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddContributeScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddContributeScreen(_props: AddContributeScreenProps): ReactElement {
  const { t } = useApp()
  const params = useAppQuery()
  const [editId, soldId] = [params.get('edit'), params.get('sold')]
  const from = editId ?? params.get('copy') ?? soldId
  const typed = { name: params.get('name') ?? '', barcode: params.get('barcode') ?? '' }
  return (
    <>
      <UiHeader title={t(editId ? 'common.edit' : 'food.create')} back={{ label: t('common.back'), to: '/' }} />
      <UiWaiting>
        {from ? (
          <FoodStartedEditor id={from} isEdited={!!editId} isSold={!!soldId} />
        ) : (
          <FoodEditor first={{ ...emptyDraft(), ...typed }} purpose={{ editId: null, copyOf: null }} />
        )}
      </UiWaiting>
    </>
  )
}
