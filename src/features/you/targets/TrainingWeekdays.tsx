import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { DayPicker, Row } from '@/components/ui'
import { EXTRA_KCAL } from '@/config/settings/dayTargets'
import { sum } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { weekDeltas } from '@/rules/energy/dayTargets'
import { EnergyStep } from './EnergyStep'
import { useTrainingDays } from './useTrainingDays'

// The rows are the targets as the days get them, and what that changes over the week.
export function TrainingWeekdays({ energy }: { energy: number }): ReactElement {
  const { t, fmt } = useApp()
  const { conf, set } = useTrainingDays()
  const { weekdays, extraKcal } = conf
  const deltas = weekDeltas(conf, energy)
  const training = deltas.find((_, weekday) => weekdays.includes(weekday))
  const rest = deltas.find((_, weekday) => !weekdays.includes(weekday))
  return (
    <div className="sect-b mt-4">
      <Item>
        <div className="you-seg">
          <DayPicker
            label={t('you.training.weekdays')}
            value={weekdays}
            onChange={(chosen) => set({ weekdays: chosen })}
          />
        </div>
      </Item>
      <EnergyStep
        title={t('you.training.extra')}
        kcal={extraKcal}
        least={EXTRA_KCAL.least}
        most={EXTRA_KCAL.most}
        onChange={(kcal) => kcal !== null && set({ extraKcal: kcal })}
      />
      {training !== undefined && (
        <Item>
          <Row
            title={t('you.training.day')}
            subtitle={rest === undefined && t('you.training.noRest.why')}
            value={<span className="num">{fmt.energy(energy + training)}</span>}
          />
        </Item>
      )}
      {training !== undefined && rest !== undefined && (
        <>
          <Item>
            <Row title={t('you.training.rest')} value={<span className="num">{fmt.energy(energy + rest)}</span>} />
          </Item>
          <Item>
            <Row title={t('you.training.off')} value={<span className="num">{fmt.energy(sum(deltas))}</span>} />
          </Item>
        </>
      )}
    </div>
  )
}
