import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { clamp } from '@/domain/numbers'
import { byZoom, isOneOf, shownIf } from './styleParts'

const BIG = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']
const SMALL = ['minor', 'service', 'track', 'busway']

const road = { type: 'line', source: 'ways', 'source-layer': 'transportation' } as const
const round = { 'line-cap': 'round', 'line-join': 'round' } as const

// Roads that are this much wider than usual.
const wideBy =
  (share: number) =>
  (...stops: number[]): ExpressionSpecification =>
    byZoom(...stops.map((stop, i) => (i % 2 ? stop * share : stop)))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function roads(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const wide = wideBy(fine.roadWidth / 100)
  const inkOf = inkFor(ink, fine)
  const bigOnes = { ...round, visibility: shownIf(fine.bigRoads) }
  const smallOnes = { ...round, visibility: shownIf(fine.smallRoads) }
  const small = wide(12, 0.4, 15, 2.6, 18, 15)
  const big = wide(7, 0.6, 13, 2.8, 15, 5.5, 18, 26)
  const edge = wide(12, 0.9, 15, 4, 18, 18)
  const bigEdge = wide(7, 1.2, 13, 4.2, 15, 7.5, 18, 30)
  return [
    {
      id: 'small-edge',
      ...road,
      minzoom: 13,
      filter: isOneOf(SMALL),
      layout: smallOnes,
      paint: { 'line-opacity': fine.smallRoads / 100, 'line-color': ink.roadEdge, 'line-width': edge },
    },
    {
      id: 'big-edge',
      ...road,
      filter: isOneOf(BIG),
      layout: bigOnes,
      paint: { 'line-opacity': fine.bigRoads / 100, 'line-color': ink.roadEdge, 'line-width': bigEdge },
    },
    ...thinWays(ink, fine),
    {
      id: 'small',
      ...road,
      minzoom: 12,
      filter: isOneOf(SMALL),
      layout: smallOnes,
      paint: { 'line-opacity': fine.smallRoads / 100, 'line-color': inkOf(ink.smallRoad), 'line-width': small },
    },
    {
      id: 'big',
      ...road,
      filter: isOneOf(BIG),
      layout: bigOnes,
      paint: { 'line-opacity': fine.bigRoads / 100, 'line-color': inkOf(ink.bigRoad), 'line-width': big },
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Paths and rails, over the edges of the roads and under the roads.
function thinWays(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const wide = wideBy(fine.roadWidth / 100)
  const inkOf = inkFor(ink, fine)
  return [
    {
      id: 'path',
      ...road,
      minzoom: 14,
      filter: isOneOf(['path']),
      layout: { ...round, visibility: shownIf(fine.paths) },
      paint: {
        'line-opacity': fine.paths / 100,
        'line-color': inkOf(ink.smallRoad),
        'line-width': wide(14, 0.8, 18, 4),
        'line-dasharray': [1.5, 2],
      },
    },
    {
      id: 'rail',
      ...road,
      minzoom: 12,
      filter: isOneOf(['rail', 'transit']),
      layout: { visibility: shownIf(fine.rails) },
      paint: { 'line-opacity': fine.rails / 100, 'line-color': inkOf(ink.house), 'line-width': wide(12, 0.8, 18, 3) },
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inkFor({ ground }: MapInk, { roadContrast }: MapFine): (color: string) => string {
  return (color) => fartherFrom(ground, color, roadContrast / 100)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The colour of a road between that of the ground and beyond its own.
function fartherFrom(ground: string, color: string, share: number): string {
  const channels = [1, 3, 5].map((at) => {
    const channel = (hex: string): number => parseInt(hex.slice(at, at + 2), 16)
    const from = channel(ground)
    return Math.round(clamp(from + (channel(color) - from) * share, 0, 255))
  })
  return `#${channels.map((one) => one.toString(16).padStart(2, '0')).join('')}`
}
