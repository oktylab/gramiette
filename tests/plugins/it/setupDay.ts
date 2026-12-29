import { it as base, vi } from 'vitest'

/** the day of the setup is 2026-12-28 */
export const it = base.extend('today', { auto: true }, () => void vi.setSystemTime('2026-12-28'))
