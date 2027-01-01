import type { ReactElement } from 'react'
import { UiIcon, UiPageLink, UiPanel, UiRowFrame, UiRowText } from '@/frontend/components/ui'
import { FOOD_PIC_LOOK, FOOD_PIC_LOOKS } from '@/frontend/config/foods/foodLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNewRowsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNewRows(_props: FoodNewRowsProps): ReactElement {
  const { t } = useApp()
  const rows = [
    { what: 'food', icon: 'apple', href: '/contribute' },
    { what: 'recipe', icon: 'bowl', href: '/recipes/new' },
  ] as const
  return (
    <UiPanel as={<div className="mb-16" />}>
      {rows.map(({ what, icon, href }) => (
        <UiRowFrame key={what} look="picture" as={<UiPageLink href={href} />}>
          <span className={uiLooks(FOOD_PIC_LOOK, FOOD_PIC_LOOKS.row, 'text-24')}>
            <UiIcon name={icon} />
          </span>
          <UiRowText title={t(`library.${what}.new`)} />
        </UiRowFrame>
      ))}
    </UiPanel>
  )
}
