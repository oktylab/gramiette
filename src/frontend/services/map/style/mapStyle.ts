import type {
  ExpressionSpecification,
  LayerSpecification,
  StyleSpecification,
  SymbolLayerSpecification,
  TerrainSpecification,
} from 'maplibre-gl'
import { MAP_INK, MAP_ZOOM, type MapInk, type MapTheme } from '@/frontend/config/map/map'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import type { MapFine } from '@/frontend/config/map/mapFine'
import type { MapSource } from '@/frontend/config/map/mapOffline'
import { byZoom, isOneOf, shownIf } from './mapExpressions'
import { mapRoads } from './mapRoads'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Layout = NonNullable<SymbolLayerSpecification['layout']>

type Paint = NonNullable<SymbolLayerSpecification['paint']>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface MapLook {
  theme: MapTheme
  is3d: boolean
  hasNames: boolean
  hasHouses: boolean
  fine: MapFine
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function names(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const paint = (percent: number): Paint => ({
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
    'text-font': [MAP_STYLE.font],
    'text-size': size * large,
    'text-padding': 2 / dense,
  })
  const growing: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 6, 12 * large, 13, 17 * large]
  const place = { type: 'symbol', source: 'ways', 'source-layer': 'place' } as const
  return [
    {
      id: MAP_STYLE.firstName,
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
      id: 'towns',
      ...place,
      filter: isOneOf(['city', 'town']),
      layout: { ...field(fine.townNames, 13), 'text-size': growing },
      paint: paint(fine.townNames),
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const kept = (source: MapSource): string => `${MAP_STYLE.keptTiles}://${source}/{z}/{x}/{y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const terrainOf = ({ fine }: Pick<MapLook, 'fine'>): TerrainSpecification => ({
  source: 'ground',
  exaggeration: fine.relief,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapStyle({ theme, is3d, hasNames, hasHouses, fine }: MapLook): StyleSpecification {
  const ink = MAP_INK[theme]
  return {
    version: 8,
    transition: { duration: 0, delay: 0 },
    sources: {
      ways: { type: 'vector', tiles: [kept('ways')], maxzoom: MAP_ZOOM.ways },
      ...(is3d && { ground: groundSource(256) }),
      shade: groundSource(512),
    },
    ...(is3d && { terrain: terrainOf({ fine }) }),
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': ink.ground } },
      ...land(ink, fine),
      ...mapRoads(ink, fine),
      ...(is3d || !hasHouses ? [] : [flatHouses(ink)]),
      ...(hasNames ? names(ink, fine) : []),
    ],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function groundSource(tileSize: number): StyleSpecification['sources'][string] {
  return {
    type: 'raster-dem',
    tiles: [kept('ground')],
    encoding: 'terrarium',
    tileSize,
    maxzoom: MAP_ZOOM.ground,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function land(ink: MapInk, fine: MapFine): LayerSpecification[] {
  const green = { layout: { visibility: shownIf(fine.green) } }
  const water = { layout: { visibility: shownIf(fine.water) } }
  const greenPaint = { 'fill-color': ink.green, 'fill-opacity': fine.green / 100 }
  const ways = { source: 'ways' }
  return [
    {
      id: 'wood',
      type: 'fill',
      ...ways,
      'source-layer': 'landcover',
      filter: isOneOf(['wood', 'grass']),
      ...green,
      paint: greenPaint,
    },
    { id: 'park', type: 'fill', ...ways, 'source-layer': 'park', ...green, paint: greenPaint },
    {
      id: 'shade',
      type: 'hillshade',
      source: 'shade',
      paint: {
        'hillshade-exaggeration': fine.hillShade / 100,
        'hillshade-illumination-anchor': 'map',
        'hillshade-illumination-direction': fine.sunFrom,
        'hillshade-shadow-color': ink.shade,
        'hillshade-highlight-color': ink.light,
        'hillshade-accent-color': ink.ground,
      },
    },
    {
      id: 'water',
      type: 'fill',
      ...ways,
      'source-layer': 'water',
      ...water,
      paint: { 'fill-color': ink.water, 'fill-opacity': fine.water / 100 },
    },
    {
      id: 'river',
      type: 'line',
      ...ways,
      'source-layer': 'waterway',
      ...water,
      paint: { 'line-color': ink.water, 'line-opacity': fine.water / 100, 'line-width': byZoom(10, 0.5, 18, 8) },
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const flatHouses = (ink: MapInk): LayerSpecification => ({
  id: 'houses',
  type: 'fill',
  source: 'ways',
  'source-layer': 'building',
  minzoom: 14,
  paint: { 'fill-color': ink.house },
})
