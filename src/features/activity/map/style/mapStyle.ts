import type { LayerSpecification, StyleSpecification, TerrainSpecification } from 'maplibre-gl'
import { MAP_INK, MAP_ZOOM, type MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { MapSource } from '@/config/offlineMap'
import { names } from './mapNames'
import { roads } from './mapRoads'
import { byZoom, isOneOf, shownIf } from './styleParts'

export type MapTheme = keyof typeof MAP_INK

export interface MapLook {
  theme: MapTheme
  is3d: boolean
  hasNames: boolean
  hasHouses: boolean
  fine: MapFine
}

// The protocol of what the phone keeps, and a tile in it.
export const KEPT = 'kept'
const kept = (source: MapSource): string => `${KEPT}://${source}/{z}/{x}/{y}`

export const terrainOf = ({ fine }: Pick<MapLook, 'fine'>): TerrainSpecification => ({
  source: 'ground',
  exaggeration: fine.relief,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map in the ink of the app: ground, water, roads, houses and names, and nothing else.
export function mapStyle({ theme, is3d, hasNames, hasHouses, fine }: MapLook): StyleSpecification {
  const ink = MAP_INK[theme]
  return {
    version: 8,
    // the ground is painted once after a change, and would keep the first step on the way to it
    transition: { duration: 0, delay: 0 },
    sources: {
      ways: { type: 'vector', tiles: [kept('ways')], maxzoom: MAP_ZOOM.ways },
      // half as large as they are: the ground is drawn in twice as many pictures
      ...(is3d && { ground: groundSource(256) }),
      // drawing the shade and raising the ground from one source makes both blurred
      shade: groundSource(512),
    },
    ...(is3d && { terrain: terrainOf({ fine }) }),
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': ink.ground } },
      ...land(ink, fine),
      ...roads(ink, fine),
      // standing up they are a layer of their own (HouseLayer)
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

const flatHouses = (ink: MapInk): LayerSpecification => ({
  id: 'houses',
  type: 'fill',
  source: 'ways',
  'source-layer': 'building',
  minzoom: 14,
  paint: { 'fill-color': ink.house },
})
