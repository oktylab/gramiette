import type { ActivityChart } from '@/frontend/features/activity/schemas/activityCharts'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Words = Record<ActivityChart['says'], (value: number) => string>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityChartWords(): Words {
  const { t, fmt } = useApp()
  const units = useActivityWayText()
  const turns = t('activity.map.fine.compass').split(' ')
  return {
    far: (metres) => {
      const { value, unit } = units.far(metres)
      return `${value} ${unit}`
    },
    speed: (kmh) => `${units.speed(kmh)} ${units.speedUnit}`,
    height: units.height,
    turn: (degrees) => turns[((Math.round(degrees / 45) % 8) + 8) % 8] ?? '',
    count: (all) => fmt.num(all, 0),
    pressure: (hPa) => `${fmt.num(hPa, 1, 1)} hPa`,
  }
}
