import type { Map as Canvas } from 'maplibre-gl'

// Squares along one side of a tile of the ground. It has half the usual size here, so half of them are as fine.
const SQUARES = 64

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `fine` is px of the picture of the ground for each px of the map: with the 2 of the library roads are blurred beside the
// houses. The ground is drawn flat into pictures first, which then lie on the hills. The library has no setting for how fine they
// are. Called when a new style has its ground and nothing of it is drawn yet.
export function drawFiner({ terrain, painter }: Canvas, fine: number): void {
  terrain.qualityFactor = fine
  terrain.meshSize = SQUARES
  // it was made with the size before
  Object.assign(painter.renderToTexture, { rttSize: terrain.tileManager.tileSize * fine })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Seen at a slant such a picture is blurred along the way it leans, unless the chip looks at more of its points.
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
