import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { fillWithCarbs, macroKcal, sharesOf } from './macroMaths'
import { MAIN_TARGETS, type TargetField } from './targetFields'
import { TargetRow } from './TargetRow'
import { WhereFrom } from './WhereFrom'

// kcal the macros may fall short of the energy, from rounding alone
const ROUNDING = 20

interface MainTargetsProps {
  draft: MacroTargets
  onField: (field: TargetField, value: number | undefined) => void
  onChange: (targets: MacroTargets) => void
}

export function MainTargets({ draft, onField, onChange }: MainTargetsProps): ReactElement {
  const { t, fmt } = useApp()
  const shares = sharesOf(draft)
  const sum = macroKcal(draft)
  const isShort = !!shares && Math.round(sum - (draft.energy ?? 0)) <= -ROUNDING
  return (
    <Section>
      {MAIN_TARGETS.map((field) => (
        <TargetRow
          key={field}
          field={field}
          value={draft[field]}
          share={field === 'energy' ? undefined : shares?.[field]}
          onChange={(value) => onField(field, value)}
        />
      ))}
      {shares && (
        <Row
          title={<span className="text-[.875rem] text-label-2">{t('you.targets.sum')}</span>}
          value={<span className="num">{fmt.energy(sum)}</span>}
        />
      )}
      {isShort && (
        <button type="button" className="lrow tap" onClick={() => onChange(fillWithCarbs(draft))}>
          <span className="lrow-t">{t('you.targets.fill')}</span>
        </button>
      )}
      <WhereFrom targets={draft} />
    </Section>
  )
}
