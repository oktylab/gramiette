import {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as Canvas,
  MercatorCoordinate,
} from 'maplibre-gl'
import { Program } from '@/features/activity/map/houses/Program'
import { OPEN_FRAGMENT, SCREEN_VERTEX, SLOPE_FRAGMENT, SLOPE_VERTEX } from './xrayShaders'
import type { Xray } from './Xray'

// Squares along a side of a tile of the ground, as many as the library draws.
const SQUARES = 64
// A window reaches so much of a tile beyond the place it is around.
const ROOM = 0.15

interface Chip {
  opened: Program
  slope: Program
  body: WebGLVertexArrayObject
  count: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Right after the ground: where a hill stands before the way it is taken out of the depths, and the slope behind it is drawn
// through it, with its roads.
export class SlopeLayer implements CustomLayerInterface {
  readonly id = 'xray-slope'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  private readonly map: Canvas
  private readonly xray: Xray
  private chip: Chip | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, xray: Xray) {
    this.map = map
    this.xray = xray
    map.on('webglcontextlost', () => {
      this.chip = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onAdd(_map: Canvas, gl: WebGL2RenderingContext): void {
    this.xray.start(gl)
    this.chip ??= {
      opened: new Program(gl, SCREEN_VERTEX, OPEN_FRAGMENT),
      slope: new Program(gl, SLOPE_VERTEX, SLOPE_FRAGMENT),
      ...netOf(gl),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  onRemove(): void {
    this.xray.stop()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  render(gl: WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    this.xray.begin(gl, input)
    const { chip, xray, map } = this
    const { frame, pictures } = xray
    if (!chip || !frame || !pictures) return
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.colorMask(false, false, false, false)
    gl.depthFunc(gl.ALWAYS)
    chip.opened.use(frame.values, pictures)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.depthFunc(gl.LEQUAL)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(chip.body)
    const { terrain, painter } = map
    const near = this.nearWindows()
    // the depths first: what lies behind that slope again is not seen
    for (const isDrawn of [false, true]) {
      gl.colorMask(isDrawn, isDrawn, isDrawn, isDrawn)
      if (isDrawn) gl.enable(gl.BLEND)
      for (const tile of terrain.tileManager.getRenderableTiles()) {
        const { canonical, wrap } = tile.tileID
        const u_picture = pictureOf(painter.renderToTexture.getTexture(tile))
        if (!u_picture || !near(canonical)) continue
        const { mainMatrix } = input.getProjectionData({ tileID: { wrap, canonical }, applyTerrainMatrix: false })
        const heights = terrain.getTerrainData(tile.tileID)
        const [red = 0, green = 0, blue = 0, off = 0] = heights.u_terrain_unpack
        chip.slope.use(
          {
            ...frame.values,
            u_matrix: new Float32Array(mainMatrix),
            u_heights_matrix: new Float32Array(heights.u_terrain_matrix),
            u_unpack: [red, green, blue],
            u_size: [heights.u_terrain_dim, off, heights.u_terrain_exaggeration],
          },
          { ...pictures, u_heights: heights.texture, u_picture },
        )
        gl.drawElements(gl.TRIANGLES, chip.count, gl.UNSIGNED_SHORT, 0)
      }
    }
    gl.bindVertexArray(null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private nearWindows(): (tile: { z: number; x: number; y: number }) => boolean {
    const places = this.xray.openPlaces.map(({ lat, lon }) => MercatorCoordinate.fromLngLat([lon, lat]))
    return (tile) => {
      const across = 2 ** tile.z
      return places.some(({ x, y }) => {
        const [right, down] = [x * across - tile.x, y * across - tile.y]
        return right > -ROOM && right < 1 + ROOM && down > -ROOM && down < 1 + ROOM
      })
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The corners of the squares of a tile, from 0 to 1, cut the way the library cuts them.
function netOf(gl: WebGL2RenderingContext): Pick<Chip, 'body' | 'count'> {
  const [corners, triangles]: [number[], number[]] = [[], []]
  const wide = SQUARES + 1
  for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) corners.push(x / SQUARES, y / SQUARES)
  for (let y = 0; y < SQUARES; y++) {
    for (let x = 0; x < SQUARES; x++) {
      const at = x + y * wide
      triangles.push(at, at + wide, at + wide + 1, at, at + wide + 1, at + 1)
    }
  }
  const body = gl.createVertexArray()
  gl.bindVertexArray(body)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return { body, count: triangles.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The library does not say what it gives.
function pictureOf(found: unknown): WebGLTexture | null {
  return found instanceof Object && 'texture' in found && found.texture instanceof WebGLTexture ? found.texture : null
}
