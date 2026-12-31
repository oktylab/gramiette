import type { Map as Canvas } from 'maplibre-gl'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawFiner({ terrain, painter }: Canvas, fine: number): void {
  terrain.qualityFactor = fine
  terrain.meshSize = MAP_STYLE.groundSquares
  Object.assign(painter.renderToTexture, { rttSize: terrain.tileManager.tileSize * fine })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sharpen(gl: WebGL2RenderingContext): void {
  const slanted = gl.getExtension('EXT_texture_filter_anisotropic')
  const { FRAMEBUFFER, COLOR_ATTACHMENT0, FRAMEBUFFER_ATTACHMENT_OBJECT_NAME, TEXTURE_2D } = gl
  const picture: unknown = gl.getFramebufferAttachmentParameter(
    FRAMEBUFFER,
    COLOR_ATTACHMENT0,
    FRAMEBUFFER_ATTACHMENT_OBJECT_NAME,
  )
  if (!slanted || !(picture instanceof WebGLTexture)) return
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(TEXTURE_2D, picture)
  gl.texParameterf(TEXTURE_2D, slanted.TEXTURE_MAX_ANISOTROPY_EXT, 8)
}
