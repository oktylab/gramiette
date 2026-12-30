import { z } from 'zod'
import { type FineAmount, MAP_FINE, type MapFine } from '@/config/mapFine'
import { StoredValue } from '@/page/storage/StoredValue'

export const MAP_INKS = ['auto', 'light', 'dark'] as const

export const LINE_SHOWS = ['plain', 'speed', 'height'] as const

const Choices = z.object({
  is3d: z.boolean().catch(true),
  hasNames: z.boolean().catch(true),
  hasHouses: z.boolean().catch(true),
  hasRaw: z.boolean().catch(true),
  ink: z.enum(MAP_INKS).catch('auto'),
  line: z.enum(LINE_SHOWS).catch('plain'),
})

export type LineShows = (typeof LINE_SHOWS)[number]

export type MapChoices = z.infer<typeof Choices>

export const mapChoices = new StoredValue('portion.map', Choices)

const ruleOf = ({ min, max, first }: FineAmount): z.ZodType<number> => z.number().min(min).max(max).catch(first)

const rules = Object.fromEntries(Object.entries(MAP_FINE).map(([key, one]) => [key, ruleOf(one)]))

// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- there is a rule for each key of MAP_FINE
export const fineMap = new StoredValue<MapFine>('portion.map.fine', z.object(rules) as unknown as z.ZodType<MapFine>)
