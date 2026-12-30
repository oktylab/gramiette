import { COLOURS, drawing, edgeFill, type EdgeFill } from './edgeFill'

const EDGE_SHARE = 0.06

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class PictureEdges {
  private readonly known = new Map<string, EdgeFill | null>()
  private context: CanvasRenderingContext2D | null = null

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
      if (isTall) context.setTransform(0, 1, 1, 0, 0, 0)
      const draw = (sx: number, sy: number, row: number): void =>
        isTall
          ? context.drawImage(picture, sx, sy, w, h, row, 0, 1, COLOURS)
          : context.drawImage(picture, sx, sy, w, h, 0, row, COLOURS, 1)
      draw(0, 0, 0)
      draw(x, y, 1)
      return edgeFill(context.getImageData(0, 0, COLOURS, 2).data, { width, height })
    } catch {
      this.context = null
      return null
    } finally {
      context.resetTransform()
    }
  }
}

export const pictureEdges = new PictureEdges()
