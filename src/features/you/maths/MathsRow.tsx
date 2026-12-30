import type { ReactElement } from 'react'
import { useEnergy } from '@/components/energy/useEnergy'
import { ENERGY, type EnergySettings } from '@/config/settings/energy'
import { goals } from '@/contracts/goals'
import { SettingRow } from '@/features/you/setting/SettingRow'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { proteinRate } from '@/rules/energy/targets/macroTargets'
import { mathsWhy, mathsWords, optionWhy } from './mathsWhy'
import { useMathsSettings } from './useMathsSettings'

interface MathsRowProps {
  id: keyof EnergySettings
}

export function MathsRow({ id }: MathsRowProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { values, change } = useMathsSettings()
  const { current: goal } = useData(goals.list, {})
  const state = useEnergy()
  const { proteinBasis, trainsFrom, fatAuto } = values
  const trainings = user.trainingDays ?? 0
  const trains = trainings >= trainsFrom
  const now = { t, fmt, values, energy: state.ready ? state : null, trainings }
  const automatic = {
    proteinPerKg: proteinRate(goal?.kind ?? 'maintain', trains, proteinBasis),
    fatPerKg: fatAuto,
  }
  return (
    <SettingRow
      id={id}
      settings={ENERGY}
      values={values}
      words={(key, option) => mathsWords(t, key, option)}
      why={mathsWhy(id, now)}
      optionWhy={(option) => optionWhy(t, id, option)}
      automatic={automatic}
      onChange={(changed) => void change(ENERGY.schema.parse(changed))}
    />
  )
}
