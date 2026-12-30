'use client'
import type { ReactElement } from 'react'
import { Row, Sheet } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { CheckIn } from '@/contracts/checkIns'
import { useApp } from '@/page/app/useApp'
import { burnDoubt } from '@/rules/energy/burn/firstGuess'
import { decidedText, pastTitle } from './pastTitle'

interface PastCheckinSheetProps {
  checkIn: CheckIn
  onClose: () => void
}

export function PastCheckinSheet({ checkIn, onClose }: PastCheckinSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { date, status, expenditure, expenditureSd } = checkIn
  const doubt = burnDoubt({ sd: expenditureSd, guess: expenditure }, energyConfig(user.settings.energyModel))
  return (
    <Sheet open onClose={onClose} title={fmt.date(date, { day: 'numeric', month: 'long', year: 'numeric' })}>
      <div className="sect-b">
        <Row title={pastTitle(checkIn, t)} value={t(`progress.status.${status}`)} />
        <Row title={t('progress.target')} value={`${decidedText(checkIn, fmt)} ${fmt.energyUnit}`} />
        <Row title={t('progress.burn')} value={`~${fmt.energyNum(expenditure)} ±${fmt.energyNum(doubt)}`} />
      </div>
    </Sheet>
  )
}
