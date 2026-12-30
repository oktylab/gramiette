import type { CustomLayerInterface, Map as Canvas } from 'maplibre-gl'
import type { HouseLayer } from '@/features/activity/map/houses/HouseLayer'
import type { WayOnScreen } from '@/features/activity/map/way/WayOnScreen'
import { GlassLayer } from './GlassLayer'
import { SlopeLayer } from './SlopeLayer'
import { WayLayer } from './WayLayer'
import { WayPicture } from './WayPicture'
import type { Xray } from './Xray'

// The houses, and the layers that make the way seen where a hill or a house stands before it, from below.
export function layersOf(
  map: Canvas,
  xray: Xray,
  { way, houses }: { way: WayOnScreen; houses: HouseLayer },
): (hasHouses: boolean) => CustomLayerInterface[] {
  const picture = new WayPicture(map)
  const slope = new SlopeLayer(map, xray)
  const over = [new WayLayer(map, xray, way, picture), new GlassLayer(map, { xray, houses, way, picture })]
  return (hasHouses) => (hasHouses ? [houses.shade, slope, houses, ...over] : [slope, ...over])
}
