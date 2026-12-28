import { z } from 'zod'
import { READING_SOURCES } from '@/domain/body'
import { named } from './typed'

// Undo of a deleted reading sends what it was. Without these a value is typed.
export const ReadingOrigin = z.object({
  source: z.enum(READING_SOURCES).default('typed'),
  sourceApp: named(80).nullish(),
})
