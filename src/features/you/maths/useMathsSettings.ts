import { ENERGY, type EnergyConfig, energyConfig, type EnergySettings } from '@/config/settings/energy'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'

interface MathsSettings {
  values: EnergyConfig
  change: (change: Partial<EnergySettings>) => Promise<boolean>
}

// Only what differs from the defaults is stored.
export function useMathsSettings(): MathsSettings {
  const { user } = useApp()
  const save = usePrefs()
  const values = energyConfig(user.settings.energyModel)
  return { values, change: (change) => save({ settings: { energyModel: ENERGY.changed({ ...values, ...change }) } }) }
}
