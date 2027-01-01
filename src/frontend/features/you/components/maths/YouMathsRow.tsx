import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import type { EnergySettings } from '@/shared/config/settings/energy'
import { YouSettingRow } from '@/frontend/features/you/components/settings/YouSettingRow'
import { energySetting } from '@/frontend/features/you/utils/maths/youEnergySettings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useBodyEnergy } from '@/frontend/hooks/body/useBodyEnergy'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMathsRowProps {
  id: keyof EnergySettings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMathsRow({ id }: YouMathsRowProps): ReactElement {
  const app = useApp()
  const { current: goal } = useSuspenseQuery(energyQueries.goals()).data
  const state = useBodyEnergy()
  const now = { ...app, energy: state.ready ? state : null, goal: goal?.kind ?? 'maintain' }
  return <YouSettingRow setting={energySetting(id, now)} />
}
