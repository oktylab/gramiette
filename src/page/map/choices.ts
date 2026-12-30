import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'

// What the line of a way tells beside where it goes.
export const LINE_SHOWS = ['plain', 'speed', 'height'] as const
export type LineShows = (typeof LINE_SHOWS)[number]

// How the fog over what is not on the phone is drawn.
export const FOG_STYLES = ['paper', 'clouds', 'mist', 'paint'] as const
export type FogStyle = (typeof FOG_STYLES)[number]

export const MAP_INKS = ['auto', 'light', 'dark'] as const

const Choices = z.object({
  /** houses and hills stand up, and the map leans */
  is3d: z.boolean().catch(true),
  hasNames: z.boolean().catch(true),
  hasHouses: z.boolean().catch(true),
  /** fog lies over all that is not on the phone, which is only dimmed without it */
  isFoggy: z.boolean().catch(false),
  fog: z.enum(FOG_STYLES).catch('paper'),
  ink: z.enum(MAP_INKS).catch('auto'),
  line: z.enum(LINE_SHOWS).catch('plain'),
})

export type MapChoices = z.infer<typeof Choices>
export const mapChoices = new StoredValue('portion.map', Choices)
