import { it as base } from 'vitest'

/** `bytes`: the file the engine hands over, more than two of the pieces the phone takes it in */
export const it = base.extend('bytes', () => new Uint8Array(2_000_000).map((_, index) => index % 251))
