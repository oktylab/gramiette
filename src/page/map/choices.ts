import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'

export const MAP_INKS = ['auto', 'light', 'dark'] as const

const Choices = z.object({
  /** houses and hills stand up, and the map leans */
  is3d: z.boolean().catch(true),
  hasNames: z.boolean().catch(true),
  /** up is where the person goes, and not north */
  turns: z.boolean().catch(false),
  ink: z.enum(MAP_INKS).catch('auto'),
})

export type MapChoices = z.infer<typeof Choices>
export const mapChoices = new StoredValue('portion.map', Choices)
