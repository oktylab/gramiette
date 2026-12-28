import { afterEach, describe, expect, it, vi } from 'vitest'
import { shrink, sizeWithin } from '@/page/photo/shrink'

const PREFIX = 'data:image/jpeg;base64,'

it.each([
  ['a photo held wide', { width: 4000, height: 3000 }, { width: 800, height: 600 }],
  ['a photo held high', { width: 3000, height: 4000 }, { width: 600, height: 800 }],
  ['exactly as large as allowed', { width: 800, height: 200 }, { width: 800, height: 200 }],
  ['a small one, which is never made larger', { width: 64, height: 48 }, { width: 64, height: 48 }],
  ['a strip, which keeps a height', { width: 8000, height: 2 }, { width: 800, height: 1 }],
])('%s', (_, size, small) => {
  expect(sizeWithin(size, 800)).toEqual(small)
})

describe('shrink', () => {
  const drawn = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nothing here looks into the picture
  const picture = {} as HTMLImageElement
  const wide = { width: 1600, height: 1200 }

  // A canvas whose JPEG has so many letters at each quality.
  function stubCanvas(lettersAt: (quality: number) => number): void {
    const toDataURL = (_type: string, quality: number): string => PREFIX + 'a'.repeat(lettersAt(quality))
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => drawn, toDataURL }) })
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('draws the whole picture in the small size and answers the bytes alone', () => {
    stubCanvas(() => 100_000)
    expect(shrink(picture, wide)).toBe('a'.repeat(100_000))
    expect(drawn.drawImage).toHaveBeenCalledExactlyOnceWith(picture, 0, 0, 800, 600)
  })

  it('takes a lower quality until it is small enough', () => {
    stubCanvas((quality) => (quality > 0.5 ? 270_001 : 270_000))
    expect(shrink(picture, wide)).toHaveLength(270_000)
  })

  it('gives up on one that stays too large', () => {
    stubCanvas(() => 270_001)
    expect(() => shrink(picture, wide)).toThrow('too large')
  })

  it('refuses a picture without a size, as of a camera that shows nothing yet', () => {
    stubCanvas(() => 100)
    expect(() => shrink(picture, { width: 0, height: 0 })).toThrow('nothing to draw')
  })
})
