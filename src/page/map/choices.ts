import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'

// What the line of a way tells beside where it goes.
export const LINE_SHOWS = ['plain', 'speed', 'height'] as const
export type LineShows = (typeof LINE_SHOWS)[number]

export const MAP_INKS = ['auto', 'light', 'dark'] as const

const Choices = z.object({
  /** houses and hills stand up, and the map leans */
  is3d: z.boolean().catch(true),
  hasNames: z.boolean().catch(true),
  hasHouses: z.boolean().catch(true),
  /** the places as the phone said them, under the line */
  hasRaw: z.boolean().catch(true),
  ink: z.enum(MAP_INKS).catch('auto'),
  line: z.enum(LINE_SHOWS).catch('plain'),
})

export type MapChoices = z.infer<typeof Choices>
export const mapChoices = new StoredValue('portion.map', Choices)
