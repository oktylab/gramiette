import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, SelectRow } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { fixedTrainings, trainingsAWeek } from '@/rules/energy/dayTargets'
import { round10 } from '@/rules/energy/propose'

const DAYS = [0, 1, 2, 3, 4, 5, 6, 7]

// How often; what each adds to a day stands in the sheet. Fixed weekdays are changed where they are set.
export function TrainingRow({ person }: { person: Person | null }): ReactElement {
  const { t, fmt, user } = useApp()
  const save = usePrefs()
  const cfg = energyConfig(user.settings.energyModel)
  const title = t('activity.training')
  const adds = (trainingDays: number): string | undefined => {
    const { training } = person ? firstGuess({ ...person, trainingDays }, cfg) : { training: 0 }
    return training > 0 ? t('activity.training.adds', { v: fmt.energy(round10(training)) }) : undefined
  }
  const trainings = trainingsAWeek(user)
  return (
    <Item id="trainingDays">
      {fixedTrainings(user.settings.dayTargets) !== null ? (
        <Row title={title} value={trainings} chevron href="/settings/targets#training" />
      ) : (
        <SelectRow
          title={title}
          value={trainings}
          options={DAYS.map((value) => ({ value, label: String(value), subtitle: adds(value) }))}
          onChange={(trainingDays) => void save({ trainingDays })}
        />
      )}
    </Item>
  )
}
