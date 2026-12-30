import { it as base } from 'vitest'

export const it = base.extend('bytes', () => new Uint8Array(2_000_000).map((_, index) => index % 251))
