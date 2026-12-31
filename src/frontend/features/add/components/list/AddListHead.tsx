import type { ReactElement } from 'react'
import { UiChoice, UiIcon, UiLater } from '@/frontend/components/ui'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ADD_VIEW_ICONS, ADD_VIEWS, type AddView } from '@/frontend/features/add/config/add'
import { AddLeftLine } from './AddLeftLine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddListHeadProps {
  view: AddView
  onPick: (view: AddView) => void
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddListHead({ view, onPick, date }: AddListHeadProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="my-4 flex min-h-44 flex-wrap items-center gap-x-20 px-4">
      <UiChoice
        look="tabs"
        label={t('food.view')}
        options={uiChoices(
          ADD_VIEWS.map((value) => ({
            value,
            label: (
              <>
                <UiIcon name={ADD_VIEW_ICONS[value]} isFilled={value === view} />
                {t(`food.${value}`)}
              </>
            ),
          })),
          view,
          onPick,
        )}
      />
      <UiLater>
        <AddLeftLine date={date} />
      </UiLater>
    </div>
  )
}
