import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import type { MapInk } from '@/frontend/config/map/map'
import { MAP_ROADS } from '@/frontend/config/map/mapLook'
import type { MapFine } from '@/frontend/config/map/mapFine'
import { inkFor } from '@/frontend/utils/map/mapColour'
import { byZoom, isOneOf, shownIf } from './mapExpressions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const wideBy =
  (share: number) =>
  (...stops: number[]): ExpressionSpecification =>
    byZoom(...stops.map((stop, i) => (i % 2 ? stop * share : stop)))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapRoads(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const wide = wideBy(fine.roadWidth / 100)
  const inkOf = inkFor(ink, fine)
  const bigOnes = { ...MAP_ROADS.round, visibility: shownIf(fine.bigRoads) }
  const smallOnes = { ...MAP_ROADS.round, visibility: shownIf(fine.smallRoads) }
  const small = wide(12, 0.4, 15, 2.6, 18, 15)
  const big = wide(7, 0.6, 13, 2.8, 15, 5.5, 18, 26)
  const edge = wide(12, 0.9, 15, 4, 18, 18)
  const bigEdge = wide(7, 1.2, 13, 4.2, 15, 7.5, 18, 30)
  return [
    {
      id: 'small-edge',
      ...MAP_ROADS.line,
      minzoom: 13,
      filter: isOneOf(MAP_ROADS.small),
      layout: smallOnes,
      paint: { 'line-opacity': fine.smallRoads / 100, 'line-color': ink.roadEdge, 'line-width': edge },
    },
    {
      id: 'big-edge',
      ...MAP_ROADS.line,
      filter: isOneOf(MAP_ROADS.big),
      layout: bigOnes,
      paint: { 'line-opacity': fine.bigRoads / 100, 'line-color': ink.roadEdge, 'line-width': bigEdge },
    },
    ...thinWays(ink, fine),
    {
      id: 'small',
      ...MAP_ROADS.line,
      minzoom: 12,
      filter: isOneOf(MAP_ROADS.small),
      layout: smallOnes,
      paint: { 'line-opacity': fine.smallRoads / 100, 'line-color': inkOf(ink.smallRoad), 'line-width': small },
    },
    {
      id: 'big',
      ...MAP_ROADS.line,
      filter: isOneOf(MAP_ROADS.big),
      layout: bigOnes,
      paint: { 'line-opacity': fine.bigRoads / 100, 'line-color': inkOf(ink.bigRoad), 'line-width': big },
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function thinWays(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const wide = wideBy(fine.roadWidth / 100)
  const inkOf = inkFor(ink, fine)
  return [
    {
      id: 'path',
      ...MAP_ROADS.line,
      minzoom: 14,
      filter: isOneOf(['path']),
      layout: { ...MAP_ROADS.round, visibility: shownIf(fine.paths) },
      paint: {
        'line-opacity': fine.paths / 100,
        'line-color': inkOf(ink.smallRoad),
        'line-width': wide(14, 0.8, 18, 4),
        'line-dasharray': [1.5, 2],
      },
    },
    {
      id: 'rail',
      ...MAP_ROADS.line,
      minzoom: 12,
      filter: isOneOf(['rail', 'transit']),
      layout: { visibility: shownIf(fine.rails) },
      paint: { 'line-opacity': fine.rails / 100, 'line-color': inkOf(ink.house), 'line-width': wide(12, 0.8, 18, 3) },
    },
  ]
}
