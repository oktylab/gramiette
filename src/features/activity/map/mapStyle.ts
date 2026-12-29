import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl'
import { HILLS, MAP_INK, MAP_SOURCES, MAP_ZOOM, type MapInk } from '@/config/map'

export type MapTheme = keyof typeof MAP_INK

export interface MapLook {
  theme: MapTheme
  is3d: boolean
  hasNames: boolean
}

// The protocol of what the phone keeps.
export const KEPT = 'kept'

const FONT = ['Hanken']
const BIG = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']
const SMALL = ['minor', 'service', 'track', 'busway']

const isOneOf = (names: string[]): ExpressionSpecification => ['match', ['get', 'class'], names, true, false]
const byZoom = (...stops: number[]): ExpressionSpecification => [
  'interpolate',
  ['exponential', 1.6],
  ['zoom'],
  ...stops,
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map in the ink of the app: ground, water, roads, houses and names, and nothing else. `tiles` is null without a
// network and nothing kept: then only the way is drawn.
export function mapStyle({ theme, is3d, hasNames }: MapLook, tiles: string[] | null): StyleSpecification {
  const ink = MAP_INK[theme]
  const kept = (url: string): string => `${KEPT}://${url}`
  return {
    version: 8,
    sources: {
      ...(tiles && { ways: { type: 'vector', tiles: tiles.map(kept), maxzoom: MAP_ZOOM.ways } }),
      ...(tiles && is3d && { ground: groundSource(kept) }),
      // drawing the shade and raising the ground from one source makes both blurred
      ...(tiles && { shade: groundSource(kept) }),
    },
    ...(tiles && is3d && { terrain: { source: 'ground', exaggeration: HILLS.raised } }),
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': ink.ground } },
      ...(tiles
        ? [...land(ink), ...roads(ink), is3d ? houses(ink) : flatHouses(ink), ...(hasNames ? names(ink) : [])]
        : []),
    ],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function groundSource(kept: (url: string) => string): StyleSpecification['sources'][string] {
  return {
    type: 'raster-dem',
    tiles: [kept(MAP_SOURCES.ground)],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: MAP_ZOOM.ground,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function land(ink: MapInk): LayerSpecification[] {
  const ways = { source: 'ways' }
  return [
    {
      id: 'wood',
      type: 'fill',
      ...ways,
      'source-layer': 'landcover',
      filter: isOneOf(['wood', 'grass']),
      paint: { 'fill-color': ink.green },
    },
    { id: 'park', type: 'fill', ...ways, 'source-layer': 'park', paint: { 'fill-color': ink.green } },
    {
      id: 'shade',
      type: 'hillshade',
      source: 'shade',
      paint: {
        'hillshade-exaggeration': 0.45,
        'hillshade-shadow-color': ink.shade,
        'hillshade-highlight-color': ink.light,
        'hillshade-accent-color': ink.ground,
      },
    },
    { id: 'water', type: 'fill', ...ways, 'source-layer': 'water', paint: { 'fill-color': ink.water } },
    {
      id: 'river',
      type: 'line',
      ...ways,
      'source-layer': 'waterway',
      paint: { 'line-color': ink.water, 'line-width': byZoom(10, 0.5, 18, 8) },
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roads(ink: MapInk): LayerSpecification[] {
  const road = { type: 'line', source: 'ways', 'source-layer': 'transportation' } as const
  const layout = { 'line-cap': 'round', 'line-join': 'round' } as const
  const small = byZoom(12, 0.4, 15, 2.6, 18, 15)
  const big = byZoom(7, 0.6, 13, 2.8, 15, 5.5, 18, 26)
  const edge = byZoom(12, 0.9, 15, 4, 18, 18)
  const bigEdge = byZoom(7, 1.2, 13, 4.2, 15, 7.5, 18, 30)
  return [
    {
      id: 'small-edge',
      ...road,
      minzoom: 13,
      filter: isOneOf(SMALL),
      layout,
      paint: { 'line-color': ink.roadEdge, 'line-width': edge },
    },
    {
      id: 'big-edge',
      ...road,
      filter: isOneOf(BIG),
      layout,
      paint: { 'line-color': ink.roadEdge, 'line-width': bigEdge },
    },
    {
      id: 'path',
      ...road,
      minzoom: 14,
      filter: isOneOf(['path']),
      layout,
      paint: { 'line-color': ink.smallRoad, 'line-width': byZoom(14, 0.8, 18, 4), 'line-dasharray': [1.5, 2] },
    },
    {
      id: 'rail',
      ...road,
      minzoom: 12,
      filter: isOneOf(['rail', 'transit']),
      paint: { 'line-color': ink.house, 'line-width': byZoom(12, 0.8, 18, 3) },
    },
    {
      id: 'small',
      ...road,
      minzoom: 12,
      filter: isOneOf(SMALL),
      layout,
      paint: { 'line-color': ink.smallRoad, 'line-width': small },
    },
    { id: 'big', ...road, filter: isOneOf(BIG), layout, paint: { 'line-color': ink.bigRoad, 'line-width': big } },
  ]
}

const HOUSES = { id: 'houses', source: 'ways', 'source-layer': 'building', minzoom: 14 } as const

const flatHouses = (ink: MapInk): LayerSpecification => ({
  ...HOUSES,
  type: 'fill',
  paint: { 'fill-color': ink.house },
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function houses(ink: MapInk): LayerSpecification {
  return {
    ...HOUSES,
    type: 'fill-extrusion',
    paint: {
      'fill-extrusion-color': ink.house,
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.6, 0.85],
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function names(ink: MapInk): LayerSpecification[] {
  const paint = { 'text-color': ink.words, 'text-halo-color': ink.halo, 'text-halo-width': 1.4 }
  const name: ExpressionSpecification = ['coalesce', ['get', 'name:latin'], ['get', 'name']]
  const field = { 'text-field': name, 'text-font': FONT }
  const place = { type: 'symbol', source: 'ways', 'source-layer': 'place' } as const
  return [
    {
      id: 'street-names',
      type: 'symbol',
      source: 'ways',
      'source-layer': 'transportation_name',
      minzoom: 14.5,
      layout: { ...field, 'symbol-placement': 'line', 'text-size': 12, 'symbol-spacing': 420 },
      paint,
    },
    {
      id: 'water-names',
      type: 'symbol',
      source: 'ways',
      'source-layer': 'water_name',
      layout: { ...field, 'text-size': 13 },
      paint,
    },
    {
      id: 'quarters',
      ...place,
      minzoom: 12,
      filter: isOneOf(['suburb', 'quarter', 'neighbourhood', 'village']),
      layout: { ...field, 'text-size': 13, 'text-padding': 26 },
      paint,
    },
    {
      id: 'towns',
      ...place,
      filter: isOneOf(['city', 'town']),
      layout: { ...field, 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 12, 13, 17] },
      paint,
    },
  ]
}
