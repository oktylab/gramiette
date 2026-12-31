import { FOOD_PICTURE_EDGE } from '@/frontend/config/foods/food'
import { foodEdgeFill, type FoodEdgeFill } from '@/frontend/utils/foods/foodEdgeFill'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class PictureEdges {
  private readonly known = new Map<string, FoodEdgeFill | null>()
  private context: CanvasRenderingContext2D | null = null

  readonly of = (picture: HTMLImageElement, address: string): FoodEdgeFill | null => {
    const known = this.known.get(address)
    if (known !== undefined) return known
    const fill = this.read(picture)
    this.known.set(address, fill)
    return fill
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawing(): CanvasRenderingContext2D | null {
    const canvas = document.createElement('canvas')
    canvas.width = FOOD_PICTURE_EDGE.colours
    canvas.height = 2
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context) context.imageSmoothingQuality = 'high'
    return context
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private read(picture: HTMLImageElement): FoodEdgeFill | null {
    const { naturalWidth: width, naturalHeight: height } = picture
    this.context ??= this.drawing()
    const { context } = this
    const { colours } = FOOD_PICTURE_EDGE
    if (!context || !width || !height) return null
    const isTall = width < height
    const edge = (side: number): number => side * 0.06
    const [w, h] = isTall ? [edge(width), height] : [width, edge(height)]
    const [x, y] = isTall ? [width - w, 0] : [0, height - h]
    try {
      context.clearRect(0, 0, colours, 2)
      if (isTall) context.setTransform(0, 1, 1, 0, 0, 0)
      const draw = (sx: number, sy: number, row: number): void =>
        isTall
          ? context.drawImage(picture, sx, sy, w, h, row, 0, 1, colours)
          : context.drawImage(picture, sx, sy, w, h, 0, row, colours, 1)
      draw(0, 0, 0)
      draw(x, y, 1)
      return foodEdgeFill(context.getImageData(0, 0, colours, 2).data, { width, height })
    } catch {
      this.context = null
      return null
    } finally {
      context.resetTransform()
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const pictureEdges = new PictureEdges()
