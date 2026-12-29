import type { ReactElement } from 'react'
import { Info } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// An estimate, so it is told in tens. Less than that is nothing to tell.
export function EnergyFact({ kcal }: { kcal: number | null }): ReactElement | null {
  const { t, fmt } = useApp()
  const tens = Math.round((kcal ?? 0) / 10) * 10
  if (!tens) return null
  return (
    <dl className="act-facts num">
      <div>
        <dt>
          {t('act.energy')}
          <Info title={t('act.energy')} wiki="activity-energy" more={t('wiki.readMore')}>
            {t('act.energy.info')}
          </Info>
        </dt>
        <dd>~{fmt.energy(tens)}</dd>
      </div>
    </dl>
  )
}
