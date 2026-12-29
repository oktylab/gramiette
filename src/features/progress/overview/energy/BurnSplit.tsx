import type { ReactElement } from 'react'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { burnParts } from '@/rules/energy/burnParts'
import { round10 } from '@/rules/energy/propose'

const PARTS = ['resting', 'activities', 'day'] as const

// Where a day's burn goes, once activities were recorded.
export function BurnSplit({ energy }: { energy: ReadyEnergy }): ReactElement | null {
  const { t, fmt } = useApp()
  const parts = burnParts(energy.burn)
  if (!parts) return null
  return (
    <div className="burn-split">
      <div aria-hidden>
        {PARTS.map((part) => (
          <i key={part} style={{ flexGrow: parts[part] }} />
        ))}
      </div>
      <dl>
        {PARTS.map((part) => (
          <div key={part}>
            <dt>{t(`progress.burn.of.${part}`)}</dt>
            <dd className="num">~{fmt.energy(round10(parts[part]))}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
