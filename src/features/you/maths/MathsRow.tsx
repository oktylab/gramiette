import type { ReactElement } from 'react'
import { SettingRow } from '@/components/settings/SettingRow'
import { ENERGY, type EnergySettings } from '@/config/settings/energy'
import { goals } from '@/contracts/goals'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { trainingsAWeek } from '@/rules/energy/dayTargets'
import { proteinRate } from '@/rules/energy/targets'
import { mathsWhy } from './mathsWhy'
import { mathsWords, optionWhy } from './mathsWords'
import { useMathsSettings } from './useMathsSettings'

interface MathsRowProps {
  id: keyof EnergySettings
  /** a person who reads one minimum needs no "men" or "women" with it */
  isOnlyFloor: boolean
}

export function MathsRow({ id, isOnlyFloor }: MathsRowProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { values, change } = useMathsSettings()
  const { data } = useAnswer(goals.list, {})
  const state = useEnergyToday().data
  const { proteinBasis, trainsFrom, fatAuto } = values
  const trainings = trainingsAWeek(user)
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
      words={(key, option) => (isOnlyFloor ? t('you.set.floor') : mathsWords(t, key, option))}
      why={mathsWhy(id, now)}
      optionWhy={(option) => optionWhy(t, id, option)}
      automatic={automatic}
      onChange={(changed) => void change(ENERGY.schema.parse(changed))}
    />
  )
}
