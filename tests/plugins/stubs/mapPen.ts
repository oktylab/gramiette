////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedPen {
  context: CanvasRenderingContext2D
  pictures: number
  areas: number
  rounds: number[]
  circles: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubbedPen(): StubbedPen {
  const state: Record<string, unknown> = { globalAlpha: 1 }
  const context = new Proxy(state, {
    get(kept, name: string) {
      if (name in kept) return kept[name]
      if (name === 'measureText') return () => ({ width: 30 })
      if (name === 'getImageData')
        return (_x: number, _y: number, width: number, height: number) => ({
          width,
          height,
          data: new Uint8ClampedArray(4 * width * height),
        })
      if (name.endsWith('Gradient')) return () => ({ addColorStop: () => undefined })
      if (name === 'clearRect') return () => void pen.pictures++
      if (name === 'fill')
        return (path?: object, how?: string) => {
          if (how === 'evenodd') pen.areas++
          if (path && 'rounds' in path) pen.rounds.push(Number(path.rounds))
        }
      if (name === 'stroke')
        return (path?: object) => {
          if (path && 'isClosed' in path && path.isClosed) pen.circles.push(String(kept.strokeStyle))
        }
      return () => undefined
    },
  })
  const nothing = { pictures: 0, areas: 0, rounds: [], circles: [] }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole canvas
  const pen: StubbedPen = { context: context as unknown as CanvasRenderingContext2D, ...nothing }
  return pen
}
