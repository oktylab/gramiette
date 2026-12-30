import type { CustomLayerInterface, CustomRenderMethodInput, Map as Canvas } from 'maplibre-gl'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { reducedMotion } from '@/page/app/look/LessMotion'
import type { FogStyle } from '@/page/map/choices'
import { type Clear, Clearings } from './Clearings'
import { CloudChip } from './CloudChip'
import { Ease } from './Ease'
import { fogOver } from './fogOver'
import { FOG_FORMS } from './fogStyles'

const COMES_MS = 420

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The fog over all that is not on the phone, under the names, the way and the dot. It is drawn with the map only, so a map that
// stands still costs nothing.
export class FogLayer implements CustomLayerInterface {
  readonly id = 'fog'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  theme: MapTheme = 'dark'
  private readonly map: Canvas
  private readonly clearings = new Clearings()
  private readonly much = new Ease(0)
  private style: FogStyle = 'paper'
  // The last one the chip was through with: a new one takes its place once it can be drawn.
  private drawn: FogStyle | null = null
  private chip: CloudChip | null = null
  // What is clear from the next picture on that has all of its land.
  private next: Clear | null = null
  private isNew = true

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
    map.on('webglcontextlost', () => {
      this.chip = null
      this.drawn = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Null for none. `much`: 0 to 1, how little of the land is seen through it. It follows a finger that moves it at once.
  show(style: FogStyle | null, much: number): void {
    const isThere = !!style && this.much.goal > 0
    this.much.go(style ? much : 0, this.isNew || isThere || reducedMotion() ? 0 : COMES_MS, performance.now())
    this.style = style ?? this.style
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  clear(next: Clear): void {
    this.next = next
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(_map: Canvas, gl: WebGL2RenderingContext): void {
    this.chip ??= new CloudChip(gl)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  prerender(gl: WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    const now = performance.now()
    this.take(now)
    const { map, chip, theme } = this
    if (!chip || !this.much.at(now)) return
    if (chip.isReady(this.style, () => map.triggerRepaint())) this.drawn = this.style
    const style = this.drawn
    if (!style) return
    const { clientWidth, clientHeight } = map.getCanvas()
    const { fine } = FOG_FORMS[style]
    chip.sheet.begin(Math.round(clientWidth * fine), Math.round(clientHeight * fine))
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.STENCIL_TEST)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    chip.of(style).use(fogOver(map, input, { style, theme, clearings: this.clearings.at(now) }), {
      u_picture: chip.picture,
    })
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (this.much.isGoing(now) || this.clearings.isMoving(now)) map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext): void {
    const much = this.much.at(performance.now())
    if (!this.chip || !this.drawn || !much) return
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    this.chip.sheet.over(much)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // It parts over a land that is there, and not over one that is still being drawn.
  private take(now: number): void {
    if (!this.next || (!this.isNew && !this.map.areTilesLoaded())) return
    this.clearings.show(this.next, !this.isNew && !reducedMotion(), now)
    this.next = null
    this.isNew = false
  }
}
