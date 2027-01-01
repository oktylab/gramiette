import { z } from 'zod'
import { MAP_INKS, MAP_LINE_SHOWS } from '@/frontend/config/map/mapChoices'
import { MAP_FINE, type MapFine } from '@/frontend/config/map/mapFine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MapChoices = z.object({
  is3d: z.boolean().catch(true),
  hasNames: z.boolean().catch(true),
  hasHouses: z.boolean().catch(true),
  hasRaw: z.boolean().catch(true),
  ink: z.enum(MAP_INKS).catch('auto'),
  line: z.enum(MAP_LINE_SHOWS).catch('plain'),
})

export type MapChoices = z.infer<typeof MapChoices>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- there is a rule for each key of MAP_FINE
export const MapFineAmounts = z.object(
  Object.fromEntries(
    Object.entries(MAP_FINE).map(([key, { min, max, first }]) => [key, z.number().min(min).max(max).catch(first)]),
  ),
) as unknown as z.ZodType<MapFine>
