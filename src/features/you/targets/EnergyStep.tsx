import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Stepper } from '@/components/ui'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'

const STEP = { kcal: 50, kj: 200 }

interface EnergyStepProps {
  title: string
  aside?: string
  kcal: number
  least: number
  most: number
  /** null while the field is empty or 0 */
  onChange: (kcal: number | null) => void
}

// Stored in kcal; typed and shown in the person's unit.
export function EnergyStep({ title, aside, kcal, least, most, onChange }: EnergyStepProps): ReactElement {
  const { fmt, user } = useApp()
  const shown = (value: number): number => Math.round(fmt.energyValue(value))
  const stored = (typed: number): number => clamp(Math.round(typed / fmt.energyValue(1)), least, most)
  return (
    <Item>
      <div className="you-seg">
        <span className="flex justify-between">
          <span className="lrow-t">{title}</span>
          {aside && <span className="num text-label-2">{aside}</span>}
        </span>
        <Stepper
          value={shown(kcal)}
          step={STEP[user.energyUnit]}
          min={shown(least)}
          max={shown(most)}
          unit={fmt.energyUnit}
          ariaLabel={title}
          onChange={(typed) => onChange(typed ? stored(typed) : null)}
        />
      </div>
    </Item>
  )
}
