import type { ReactElement } from 'react'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { SetupRestoreButton } from './SetupRestoreButton'
import type { SetupStepName } from '@/frontend/features/setup/config/setup'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupFootProps {
  step: SetupStepName
  isAgain: boolean
  isDisabled: boolean
  isHidden: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupFoot({ step, isAgain, isDisabled, isHidden }: SetupFootProps): ReactElement {
  const { t } = useApp()
  const words: Partial<Record<SetupStepName, string>> = {
    welcome: t('setup.start'),
    result: isAgain ? t('setup.save') : t('setup.finish'),
  }
  return (
    <footer className="sticky bottom-0 z-4 grid gap-4 bg-page pt-10 pb-[calc(16px+var(--spacing-safe-b))] low:auto-cols-fr low:grid-flow-col">
      <UiButton as={<button type="submit" hidden={isHidden} />} look="primary" isOff={isDisabled}>
        {words[step] ?? t('setup.next')}
      </UiButton>
      {step === 'welcome' && <SetupRestoreButton />}
    </footer>
  )
}
