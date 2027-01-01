import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { DEGREE } from '@/shared/config/system/units'
import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/frontend/config/map/map'
import { MAP_DOT } from '@/frontend/config/map/mapMarks'
import { MAP_HAZE } from '@/frontend/config/map/mapLook'
import { eyeOf } from '@/frontend/services/map/camera/mapEye'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawDot(pen: CanvasRenderingContext2D, { x, y }: UiPoint, color: string, radius: number): void {
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.fillStyle = color
  pen.fill()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawRing(
  pen: CanvasRenderingContext2D,
  { x, y }: UiPoint,
  { along: [, color] }: MapInk,
  radius: number,
): void {
  pen.save()
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.globalAlpha = MAP_DOT.ringAlpha
  pen.fillStyle = color
  pen.fill()
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function newSheet(): HTMLCanvasElement {
  const sheet = document.createElement('canvas')
  sheet.className = uiLooks('pointer-events-none absolute inset-0 size-full')
  sheet.setAttribute('aria-hidden', 'true')
  return sheet
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function freshSheet(map: Canvas, sheet: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const { width, height, clientWidth } = map.getCanvas()
  if (sheet.width !== width) sheet.width = width
  if (sheet.height !== height) sheet.height = height
  const pen = sheet.getContext('2d')
  const ratio = clientWidth ? width / clientWidth : 1
  pen?.setTransform(ratio, 0, 0, ratio, 0, 0)
  pen?.clearRect(0, 0, width, height)
  return pen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawHaze(pen: CanvasRenderingContext2D, map: Canvas, color: string, strength: number): void {
  const { clientWidth } = map.getCanvas()
  const middle = map.project(map.getCenter()).y
  const eye = eyeOf(map)
  const { stops, thick } = MAP_HAZE
  const lean = Math.tan(map.getPitch() * DEGREE)
  if (middle <= 0 || !lean) return
  const air = pen.createLinearGradient(0, 0, 0, middle)
  for (let i = 0; i <= stops; i++) {
    const left = 1 - ((middle * (1 - i / stops)) / eye) * lean
    const share = left <= 0 ? 1 : 1 - Math.exp(-strength * thick * (1 / left - 1))
    const alpha = Math.round(255 * share)
      .toString(16)
      .padStart(2, '0')
    air.addColorStop(i / stops, `${color}${alpha}`)
  }
  pen.fillStyle = air
  pen.fillRect(0, 0, clientWidth, middle)
}
