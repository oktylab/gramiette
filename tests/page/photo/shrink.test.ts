import { describe, expect, it as base, vi } from 'vitest'
import { shrink, sizeWithin } from '@/page/photo/shrink'

/**
 * `picture` and its size, `wide`; `drawn`: what was drawn on the canvas; `stubCanvas(lettersAt)`: one whose JPEG has so
 * many letters at each quality
 */
const it = base
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nothing here looks into the picture
  .extend('picture', () => ({}) as HTMLImageElement)
  .extend('wide', { width: 1600, height: 1200 })
  .extend('drawn', () => ({ fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() }))
  .extend('stubCanvas', ({ drawn }) => (lettersAt: (quality: number) => number): void => {
    const toDataURL = (_type: string, quality: number): string =>
      `data:image/jpeg;base64,${'a'.repeat(lettersAt(quality))}`
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => drawn, toDataURL }) })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('sizeWithin', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['a photo held wide', { width: 4000, height: 3000 }, { width: 800, height: 600 }],
    ['a photo held high', { width: 3000, height: 4000 }, { width: 600, height: 800 }],
    ['exactly as large as allowed', { width: 800, height: 200 }, { width: 800, height: 200 }],
    ['a small one, which is never made larger', { width: 64, height: 48 }, { width: 64, height: 48 }],
    ['a strip, which keeps a height', { width: 8000, height: 2 }, { width: 800, height: 1 }],
  ])('%s', (_, size, small) => {
    expect(sizeWithin(size, 800)).toEqual(small)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('shrink', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws the whole picture in the small size and answers the bytes alone', ({
    picture,
    wide,
    drawn,
    stubCanvas,
  }) => {
    stubCanvas(() => 100_000)
    expect(shrink(picture, wide)).toBe('a'.repeat(100_000))
    expect(drawn.drawImage).toHaveBeenCalledExactlyOnceWith(picture, 0, 0, 800, 600)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a lower quality until it is small enough', ({ picture, wide, stubCanvas }) => {
    stubCanvas((quality) => (quality > 0.5 ? 270_001 : 270_000))
    expect(shrink(picture, wide)).toHaveLength(270_000)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives up on one that stays too large', ({ picture, wide, stubCanvas }) => {
    stubCanvas(() => 270_001)
    expect(() => shrink(picture, wide)).toThrow('too large')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a picture without a size, as of a camera that shows nothing yet', ({ picture, stubCanvas }) => {
    stubCanvas(() => 100)
    expect(() => shrink(picture, { width: 0, height: 0 })).toThrow('nothing to draw')
  })
})
