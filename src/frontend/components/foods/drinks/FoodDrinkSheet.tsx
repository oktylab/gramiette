import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { type ReactElement, useEffect, useState } from 'react'
import { whereQuery } from '@/frontend/utils/foods/foodEntry'
import { UiSheet } from '@/frontend/components/ui'
import type { FoodDrinkKind } from '@/frontend/config/foods/foodDrinks'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { useApp } from '@/frontend/hooks/app/useApp'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { FoodDrinkForm } from './FoodDrinkForm'
import { FoodDrinkGrid } from './FoodDrinkGrid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkSheetProps {
  isOpen: boolean
  onClose: () => void
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkSheet({ isOpen, onClose, date }: FoodDrinkSheetProps): ReactElement {
  const { t } = useApp()
  const [kind, setKind] = useState<FoodDrinkKind | null>(null)
  const isChosen = isOpen && !!kind
  useEffect(() => (isChosen ? navigationLayers.add(() => setKind(null)) : undefined), [isChosen])

  function close(): void {
    setKind(null)
    onClose()
  }
  function scan(): void {
    close()
    openPage(`/scan?${whereQuery({ date, meal: DRINKS_SLOT })}`)
  }
  return (
    <UiSheet
      isOpen={isOpen}
      onClose={close}
      title={kind ? t(`drinks.kind.${kind.id}`) : t('food.drink')}
      {...(kind && { onBack: () => setKind(null) })}
    >
      {kind ? (
        <FoodDrinkForm key={kind.id} kind={kind} date={date} onClose={close} />
      ) : (
        <FoodDrinkGrid onPick={setKind} onScan={scan} />
      )}
    </UiSheet>
  )
}
