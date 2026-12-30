import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { RestoreButton } from './RestoreButton'
import type { Step } from './useSteps'

interface SetupFootProps {
  step: Step
  isAgain: boolean
  isDisabled: boolean
  isHidden: boolean
}

export function SetupFoot({ step, isAgain, isDisabled, isHidden }: SetupFootProps): ReactElement {
  const { t } = useApp()
  const words: Partial<Record<Step, string>> = {
    welcome: t('setup.start'),
    result: isAgain ? t('setup.save') : t('setup.finish'),
  }
  return (
    <footer className="su-foot">
      <button type="submit" className="btn primary" disabled={isDisabled} hidden={isHidden}>
        {words[step] ?? t('setup.next')}
      </button>
      {step === 'welcome' && <RestoreButton />}
    </footer>
  )
}
