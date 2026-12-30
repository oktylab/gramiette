import type { ReactElement } from 'react'
import { Item, SelectRow } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import { round10 } from '@/domain/numbers'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { firstGuess } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'

const DAYS = [0, 1, 2, 3, 4, 5, 6, 7]

export function TrainingRow({ person }: { person: Person | null }): ReactElement {
  const { t, fmt, user } = useApp()
  const save = usePrefs()
  const cfg = energyConfig(user.settings.energyModel)
  const title = t('activity.training')
  const adds = (trainingDays: number): string | undefined => {
    const { training } = person ? firstGuess({ ...person, trainingDays }, cfg) : { training: 0 }
    return training > 0 ? t('activity.training.adds', { v: fmt.energy(round10(training)) }) : undefined
  }
  return (
    <Item id="trainingDays">
      <SelectRow
        title={title}
        value={user.trainingDays ?? 0}
        options={DAYS.map((value) => ({ value, label: String(value), subtitle: adds(value) }))}
        onChange={(trainingDays) => void save({ trainingDays })}
      />
    </Item>
  )
}
