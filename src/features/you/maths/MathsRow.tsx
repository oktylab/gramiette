import type { ReactElement } from 'react'
import { SettingRow } from '@/features/you/setting/SettingRow'
import { ENERGY, type EnergySettings } from '@/config/settings/energy'
import { goals } from '@/contracts/goals'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { proteinRate } from '@/rules/energy/targets'
import { mathsWhy } from './mathsWhy'
import { mathsWords, optionWhy } from './mathsWords'
import { useMathsSettings } from './useMathsSettings'

interface MathsRowProps {
  id: keyof EnergySettings
}

export function MathsRow({ id }: MathsRowProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { values, change } = useMathsSettings()
  const { data } = useAnswer(goals.list, {})
  const state = useEnergyToday().data
  const { proteinBasis, trainsFrom, fatAuto } = values
  const trainings = user.trainingDays ?? 0
  const trains = trainings >= trainsFrom
  const now = { t, fmt, values, energy: state?.ready ? state : null, trainings }
  const automatic = {
    proteinPerKg: proteinRate(data?.current?.kind ?? 'maintain', trains, proteinBasis),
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
