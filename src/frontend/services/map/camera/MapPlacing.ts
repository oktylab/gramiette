import type { Map as Canvas, PaddingOptions } from 'maplibre-gl'
import { MAP_CAMERA } from '@/frontend/config/map/mapCamera'
import type { MapHandState, MapView } from '@/frontend/schemas/map/mapView'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import type { MapShownDot } from '@/frontend/services/map/line/MapGlide'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { isCovered, isElsewhere, tiltOf, pointOf, showArea, showWay, zoomAt, zoomBack } from './mapCamera'
import { MapGoing } from './MapGoing'
import { hereOn, phoneOn } from './mapHere'
import { MapHand } from './MapHand'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapPlacing {
  readonly hand: MapHand
  isPlaced = false
  private isComing = false
  private readonly canvas: Canvas
  private readonly view: () => MapView
  private readonly going: MapGoing

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, view: () => MapView, moved: (hand: MapHandState) => void) {
    this.canvas = canvas
    this.view = view
    this.hand = new MapHand(canvas, () => view().isLive, moved)
    this.going = new MapGoing(canvas)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(before: MapView, view: MapView): void {
    const isGoing = isElsewhere(before, view)
    const isOther = view.isLive !== before.isLive
    if (isGoing && (isOther || (view.at === before.at && this.hand.now !== 'ahead'))) this.hand.set('off')
    const isPanel = isCovered(before, view)
    if (view.again && !before.again) this.comeBack('off')
    else if (isPanel || !this.isPlaced || isGoing) this.place(isPanel ? MAP_CAMERA.panelMs : MAP_CAMERA.moveMs)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  comeBack(hand: 'off' | 'ahead'): void {
    this.isComing = true
    const zoom = zoomBack(hereOn(this.view()), this.view(), this.canvas.getZoom())
    if (mapPicked.shown.now()) mapPicked.shown.tell(null)
    this.hand.set(hand)
    this.place(MAP_CAMERA.moveMs, zoom)
    this.isComing = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  place(ms: number, near?: number): void {
    const { bottom, right } = this.view().covered
    if (!bottom && !right) return
    const duration = reducedMotion() || !this.isPlaced ? 0 : ms
    const padding: PaddingOptions = { ...this.view().covered, left: 0 }
    const isAsked = this.isComing || !this.isPlaced
    const area = mapPicked.shown.now()
    if (area && !this.isPlaced) this.hand.set('sent')
    if (area && this.hand.now === 'sent') {
      this.isPlaced = true
      showArea(this.canvas, area, padding, duration)
    } else if (this.view().isLive) this.placeHere(padding, duration, near)
    else if (this.hand.now === 'off' && showWay(this.canvas, this.view(), { duration, isAsked })) this.isPlaced = true
  }
  readonly goAlong = ({ place, heading }: MapShownDot): boolean => {
    const isFree = this.isPlaced && this.hand.isWithDot && !this.canvas.isMoving()
    if (!place || !this.view().isLive || !isFree) return false
    return this.going.to(place, this.hand.now === 'ahead' ? heading : null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private placeHere(padding: PaddingOptions, duration: number, near?: number): void {
    const place = hereOn(this.view())
    if (!place || this.hand.now === 'away' || this.hand.isHeld) return
    const zoom = near ?? (this.isPlaced ? this.canvas.getZoom() : zoomAt(place))
    this.isPlaced = true
    const up = this.hand.now === 'ahead' ? phoneOn(this.view()).heading : 0
    const turned = (this.hand.now === 'off' || this.hand.now === 'ahead') && {
      pitch: tiltOf(this.view()),
      bearing: up ?? this.canvas.getBearing(),
    }
    this.canvas.easeTo({ center: pointOf(place), zoom, padding, duration, ...turned })
  }
}
