import { type ReactElement, useState } from 'react'
import { FoodDrinkSheet } from '@/frontend/components/foods/drinks/FoodDrinkSheet'
import { UiButton, UiIcon, UiLater } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { goHome } from '@/frontend/services/navigation/navigationGoBack'
import { AddWeighSheet } from './AddWeighSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddOtherLogsProps {
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddOtherLogs({ date }: AddOtherLogsProps): ReactElement {
  const { t } = useApp()
  const [open, setOpen] = useState<'drink' | 'weight' | null>(null)
  const close = (): void => setOpen(null)

  function show(day: string): void {
    foodAdding.close()
    goHome(day)
  }

  return (
    <div className="@container mb-4">
      <div className="flex flex-wrap gap-8">
        {(['drink', 'weight'] as const).map((is) => (
          <UiButton key={is} size="share" onClick={() => setOpen(is)}>
            <UiIcon name={is === 'drink' ? 'cup' : 'scale'} look="spare" />
            {t(`food.other.${is}`)}
          </UiButton>
        ))}
      </div>
      <FoodDrinkSheet isOpen={open === 'drink'} onClose={close} date={date} />
      {open === 'weight' && (
        <UiLater>
          <AddWeighSheet day={date} onClose={close} onSaved={show} />
        </UiLater>
      )}
    </div>
  )
}
