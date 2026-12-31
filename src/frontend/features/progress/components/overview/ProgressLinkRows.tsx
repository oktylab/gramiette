import type { ReactElement } from 'react'
import { UiRow, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressNutrientsValue } from './ProgressNutrientsValue'
import { ProgressWaistValue } from './ProgressWaistValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressLinkRowsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressLinkRows(_props: ProgressLinkRowsProps): ReactElement {
  const { t } = useApp()
  return (
    <UiPanel>
      <UiRow href="/nutrients" title={t('progress.link.nutrients')} value={<ProgressNutrientsValue />} hasChevron />
      <UiRow href="/body" title={t('progress.link.body')} value={<ProgressWaistValue />} hasChevron />
      <UiRow href="/progress/drinks" title={t('progress.drinks')} hasChevron />
    </UiPanel>
  )
}
