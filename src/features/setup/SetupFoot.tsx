import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { RestoreButton } from './steps/RestoreButton'
import type { Step } from './useSteps'

interface SetupFootProps {
  step: Step
  /** opened from the settings: the diary is there already */
  isAgain: boolean
  isDisabled: boolean
}

export function SetupFoot({ step, isAgain, isDisabled }: SetupFootProps): ReactElement {
  const { t } = useApp()
  const next = t('setup.next')
  const words: Record<Step, string> = {
    language: t('setup.start'),
    body: next,
    activity: next,
    goal: next,
    result: isAgain ? t('setup.save') : t('setup.finish'),
  }
  return (
    <footer className="su-foot">
      <button type="submit" className="btn primary" disabled={isDisabled}>
        {words[step]}
      </button>
      {step === 'language' && <RestoreButton />}
    </footer>
  )
}
