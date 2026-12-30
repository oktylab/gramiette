import { ENERGY, energyConfig, type EnergyConfig, type EnergySettings } from '@/config/settings/energy'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

interface MathsSettings {
  values: EnergyConfig
  change: (change: Partial<EnergySettings>) => Promise<boolean>
}

export function useMathsSettings(): MathsSettings {
  const { user } = useApp()
  const save = usePrefs()
  const values = energyConfig(user.settings.energyModel)
  return { values, change: (change) => save({ settings: { energyModel: ENERGY.changed({ ...values, ...change }) } }) }
}
