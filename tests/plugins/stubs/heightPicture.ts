import { vi } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SIDE = 256

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubHeightPicture(metresAt: (east: number, south: number) => number): void {
  const data = new Uint8ClampedArray(4 * SIDE * SIDE)
  for (let i = 0; i < SIDE * SIDE; i++) {
    const raised = metresAt(((i % SIDE) + 0.5) / SIDE, (Math.floor(i / SIDE) + 0.5) / SIDE) + 32_768
    data.set([Math.floor(raised / 256), Math.floor(raised) % 256, Math.floor((raised % 1) * 256), 255], 4 * i)
  }
  vi.stubGlobal('createImageBitmap', async () => ({ width: SIDE, height: SIDE, close: () => undefined }))
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext = (): object => ({ drawImage: () => undefined, getImageData: () => ({ data }) })
    },
  )
}
