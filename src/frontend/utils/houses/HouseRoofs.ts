import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { HOUSE_ROOF } from '@/frontend/config/houses/houseMesh'
import type { MapSite } from '@/frontend/utils/map/mapHeights'
import { HouseGround } from './HouseGround'
import { placesOnEdge } from './houseEdge'
import { leanOver, type HouseRoof, roomOver } from './houseRoof'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HouseRoofs {
  private readonly site: MapSite
  private readonly under: HouseGround
  private readonly line: HouseGround

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(site: MapSite) {
    this.site = site
    this.under = new HouseGround(site)
    this.line = new HouseGround(site)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  roofOf({ rings, middle, top }: { rings: number[][]; middle: UiPoint; top: number }): HouseRoof {
    const { under, line } = this
    const { aroundM } = HOUSE_ROOF
    under.clear()
    for (const ring of rings) under.addWalls(ring)
    under.addInside(rings)
    line.clear()
    for (const { x, y } of placesOnEdge(rings[0] ?? [], this.site.across)) {
      line.add(x, y)
      line.add(x - aroundM, y)
      line.add(x + aroundM, y)
      line.add(x, y - aroundM)
      line.add(x, y + aroundM)
    }
    const known = line.count ? line : under
    const level = Math.max(HOUSE_ROOF.levelM, top)
    const lean = known.mostFall < level ? null : leanOver(known, level)
    if (!lean) return { east: 0, south: 0, high: Math.max(known.mean + top, under.highest + HOUSE_ROOF.clearM) }
    const [usual, highest] = [roomOver(known, lean, middle).mean, roomOver(under, lean, middle).most]
    return { ...lean, high: Math.max(usual + top, highest + HOUSE_ROOF.clearM) }
  }
}
