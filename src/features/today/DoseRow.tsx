import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Dose } from './dosesByTime'

interface DoseRowProps {
  dose: Dose
  isTaken: boolean
  onToggle: () => void
}

export function DoseRow({ dose, isTaken, onToggle }: DoseRowProps): ReactElement {
  const { t } = useApp()
  const { name } = dose.item.supplement
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isTaken}
      aria-label={t(isTaken ? 'today.untake.aria' : 'today.take.aria', { name })}
      className="food-l dose"
      onClick={onToggle}
    >
      <Icon name={isTaken ? 'checkCircle' : 'circle'} fill={isTaken} />
      <span className="food-n min-w-0 flex-1">{name}</span>
    </button>
  )
}
