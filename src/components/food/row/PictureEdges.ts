import { type EdgeFill, edgeFill } from './edgeFill'
import { COLOURS, EDGE_SHARE } from './edgeFill.const'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What goes around each picture, worked out once from a drawing of its edges of a few pixels.
class PictureEdges {
  private readonly known = new Map<string, EdgeFill | null>()
  private context: CanvasRenderingContext2D | null = null

  // Null where the pixels of the picture may not be read: it then stands on the plain square.
  readonly of = (picture: HTMLImageElement, address: string): EdgeFill | null => {
    const known = this.known.get(address)
    if (known !== undefined) return known
    const fill = this.read(picture)
    this.known.set(address, fill)
    return fill
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private read(picture: HTMLImageElement): EdgeFill | null {
    const { naturalWidth: width, naturalHeight: height } = picture
    this.context ??= drawing()
    const { context } = this
    if (!context || !width || !height) return null
    const isTall = width < height
    const [w, h] = isTall ? [width * EDGE_SHARE, height] : [width, height * EDGE_SHARE]
    const [x, y] = isTall ? [width - w, 0] : [0, height - h]
    try {
      context.clearRect(0, 0, COLOURS, 2)
      // both edges lie down as a row each; those of a tall picture are turned
      if (isTall) context.setTransform(0, 1, 1, 0, 0, 0)
      const draw = (sx: number, sy: number, row: number): void =>
        isTall
          ? context.drawImage(picture, sx, sy, w, h, row, 0, 1, COLOURS)
          : context.drawImage(picture, sx, sy, w, h, 0, row, COLOURS, 1)
      draw(0, 0, 0)
      draw(x, y, 1)
      return edgeFill(context.getImageData(0, 0, COLOURS, 2).data, { width, height })
    } catch {
      // from a place that does not let its pixels be read, after which this drawing cannot be read any more either
      this.context = null
      return null
    } finally {
      context.resetTransform()
    }
  }
}

export const pictureEdges = new PictureEdges()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawing(): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas')
  canvas.width = COLOURS
  canvas.height = 2
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (context) context.imageSmoothingQuality = 'high'
  return context
}
