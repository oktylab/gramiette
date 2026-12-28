import type { ReactElement } from 'react'
import { Segmented, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { OwnWeek } from './OwnWeek'
import { TrainingWeekdays } from './TrainingWeekdays'
import { useTrainingDays } from './useTrainingDays'

// More food on training days, taken from the rest days as far as they can give it.
export function TrainingSheet({ energy, onClose }: { energy: number; onClose: () => void }): ReactElement {
  const { t } = useApp()
  const { conf, set } = useTrainingDays()
  return (
    <Sheet open onClose={onClose} title={t('you.training')}>
      <Segmented
        label={t('you.training')}
        value={conf.source}
        onChange={(source) => set({ source })}
        options={[
          { value: 'weekdays', label: t('you.training.weekdays') },
          { value: 'custom', label: t('you.training.custom') },
        ]}
      />
      {conf.source === 'weekdays' ? <TrainingWeekdays energy={energy} /> : <OwnWeek energy={energy} />}
    </Sheet>
  )
}
