import type { ReactElement } from 'react'
import { UiRow, UiSheet, UiPanel } from '@/frontend/components/ui'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { CheckIn } from '@/shared/schemas/energy/checkIns'
import { useApp } from '@/frontend/hooks/app/useApp'
import { burnDoubt } from '@/shared/calculations/energy/firstGuess'
import { decidedText, pastTitle } from '@/frontend/features/you/utils/plan/youPastTitle'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPastCheckinSheetProps {
  checkIn: CheckIn
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPastCheckinSheet({ checkIn, onClose }: YouPastCheckinSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { date, status, expenditure, expenditureSd } = checkIn
  const doubt = burnDoubt({ sd: expenditureSd, guess: expenditure }, energyConfig(user.settings.energyModel))
  return (
    <UiSheet isOpen onClose={onClose} title={fmt.date(date, { day: 'numeric', month: 'long', year: 'numeric' })}>
      <UiPanel>
        <UiRow title={pastTitle(checkIn, t)} value={t(`progress.status.${status}`)} />
        <UiRow title={t('progress.target')} value={`${decidedText(checkIn, fmt)} ${fmt.energyUnit}`} />
        <UiRow title={t('progress.burn')} value={`~${fmt.energyNum(expenditure)} ±${fmt.energyNum(doubt)}`} />
      </UiPanel>
    </UiSheet>
  )
}
