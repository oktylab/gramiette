import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { SelectRow } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { round10 } from '@/rules/energy/propose'
import { DAYS } from './TrainingRow.const'

// How often; what each adds to a day stands in the sheet.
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
