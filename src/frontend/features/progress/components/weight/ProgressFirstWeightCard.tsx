import { type ReactElement, useState } from 'react'
import { BodyWeighSheet } from '@/frontend/components/body/BodyWeighSheet'
import { UiCard, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressFirstWeightCardProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressFirstWeightCard(_props: ProgressFirstWeightCardProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <UiCard title={t('progress.weight')}>
      <UiButton look="primary" space={3} onClick={() => setIsOpen(true)}>
        {t('progress.weigh')}
      </UiButton>
      {isOpen && <BodyWeighSheet lastKg={null} onClose={() => setIsOpen(false)} />}
    </UiCard>
  )
}
