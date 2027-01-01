import type { ReactElement } from 'react'
import { FoodSourceMark } from '@/frontend/components/foods/row/FoodSourceMark'
import { UiRow, UiSwitch, UiRowBox } from '@/frontend/components/ui'
import type { SourceInfo } from '@/shared/config/foods/foodSources'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSourceRowProps {
  source: SourceInfo
  isOn: boolean
  onChange: (isOn: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSourceRow({ source, isOn, onChange }: YouSourceRowProps): ReactElement {
  const { user } = useApp()
  const { id, country, name } = source
  const place = country && new Intl.DisplayNames([user.locale], { type: 'region' }).of(country)
  const title = place ?? name
  return (
    <UiRowBox id={id}>
      <UiRow
        title={
          <>
            <FoodSourceMark source={id} />
            {title}
          </>
        }
      >
        <UiSwitch isOn={isOn} onChange={onChange} label={title} />
      </UiRow>
    </UiRowBox>
  )
}
