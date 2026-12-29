import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'

// Seconds of a fast and of a slow part.
export const INTERVALS = {
  off: { fast: 0, slow: 0 },
  half: { fast: 30, slow: 30 },
  one: { fast: 60, slow: 60 },
  two: { fast: 120, slow: 60 },
  three: { fast: 180, slow: 60 },
} as const
export type Intervals = keyof typeof INTERVALS
export const INTERVAL_IDS = ['off', 'half', 'one', 'two', 'three'] as const satisfies Intervals[]

const Choices = z.object({
  speaks: z.boolean().catch(false),
  keepsScreen: z.boolean().catch(false),
  intervals: z.enum(INTERVAL_IDS).catch('off'),
})

// Of this phone and not of the diary: another phone has another pocket.
export const recordingChoices = new StoredValue('portion.recording.choices', Choices)
