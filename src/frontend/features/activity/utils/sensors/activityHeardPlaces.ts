import type { ActivityCharted } from '@/frontend/features/activity/schemas/activityCharts'
import type { MapHeard } from '@/frontend/schemas/map/mapView'
import { seenAt } from './activitySensorPlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityHeardPlaces(charts: ActivityCharted[], second: number): MapHeard[] {
  const places = charts.map((chart) => seenAt(chart, second).one?.place)
  return places.filter((place) => place !== undefined).toReversed()
}
