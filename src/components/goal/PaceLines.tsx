import type { ReactElement } from 'react'
import { Info } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import type { PaceWay } from './paceWay'
import { problemText } from './problemText'
import { paceWarnings } from './warningText'

interface PaceLinesProps {
  way: PaceWay
  problem: OwnPaceProblem | null
  today: string
}

// Under the fields, so that nothing above moves: what cannot be, and the first thing the pace goes past.
export function PaceLines({ way, problem, today }: PaceLinesProps): ReactElement {
  const app = useApp()
  const { t } = app
  // the line above it already says what holds the pace
  const warnings = paceWarnings(problem ? { ...way, limit: null } : way, app)
  return (
    <>
      {problem && (
        <div className="lrow">
          <span className="lrow-m small num text-danger" role="alert">
            {problemText(problem, today, app)}
          </span>
        </div>
      )}
      {warnings[0] && (
        <div className="lrow">
          <span className="lrow-m small num">{warnings[0].text}</span>
          <Info title={t('goal.warn')} wiki="pace-of-loss" more={t('wiki.readMore')}>
            {warnings.map(({ text, risk }) => (
              <div key={text}>
                <p className="font-[550] text-label">{text}</p>
                <p>{risk}</p>
              </div>
            ))}
          </Info>
        </div>
      )}
    </>
  )
}
