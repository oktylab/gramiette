import type { ExpressionSpecification, LayerSpecification, SymbolLayerSpecification } from 'maplibre-gl'
import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { isOneOf, shownIf } from './styleParts'

type Layout = NonNullable<SymbolLayerSpecification['layout']>

const FONT = ['Hanken']

// The first of them, under which the houses stand.
export const FIRST_NAME = 'street-names'
export const TOWN_NAMES = 'towns'

export function names(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const paint = (percent: number): SymbolLayerSpecification['paint'] => ({
    'text-color': ink.words,
    'text-halo-color': ink.halo,
    'text-halo-width': fine.nameEdge,
    'text-opacity': percent / 100,
  })
  const name: ExpressionSpecification = ['coalesce', ['get', 'name:latin'], ['get', 'name']]
  const [large, dense] = [fine.nameSize / 100, fine.nameDensity / 100]
  const field = (percent: number, size: number): Layout => ({
    visibility: shownIf(percent),
    'text-field': name,
    'text-font': FONT,
    'text-size': size * large,
    'text-padding': 2 / dense,
  })
  const growing: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 6, 12 * large, 13, 17 * large]
  const place = { type: 'symbol', source: 'ways', 'source-layer': 'place' } as const
  return [
    {
      id: FIRST_NAME,
      type: 'symbol',
      source: 'ways',
      'source-layer': 'transportation_name',
      minzoom: 14.5,
      layout: { ...field(fine.streetNames, 12), 'symbol-placement': 'line', 'symbol-spacing': 420 / dense },
      paint: paint(fine.streetNames),
    },
    {
      id: 'water-names',
      type: 'symbol',
      source: 'ways',
      'source-layer': 'water_name',
      layout: field(fine.water, 13),
      paint: paint(fine.water),
    },
    {
      id: 'quarters',
      ...place,
      minzoom: 12,
      filter: isOneOf(['suburb', 'quarter', 'neighbourhood', 'village']),
      layout: { ...field(fine.quarterNames, 13), 'text-padding': 26 / dense },
      paint: paint(fine.quarterNames),
    },
    {
      id: TOWN_NAMES,
      ...place,
      filter: isOneOf(['city', 'town']),
      layout: { ...field(fine.townNames, 13), 'text-size': growing },
      paint: paint(fine.townNames),
    },
  ]
}
