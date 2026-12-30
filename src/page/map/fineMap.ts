import { z } from 'zod'
import { type FineAmount, MAP_FINE, type MapFine } from '@/config/mapFine'
import { StoredValue } from '@/page/storage/StoredValue'

const ruleOf = ({ min, max, first }: FineAmount): z.ZodType<number> => z.number().min(min).max(max).catch(first)

const rules = Object.fromEntries(Object.entries(MAP_FINE).map(([key, one]) => [key, ruleOf(one)]))

// How somebody tuned the map. What is not in the limits any more is as it is for everybody.
// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- there is a rule for each key of MAP_FINE
export const fineMap = new StoredValue<MapFine>('portion.map.fine', z.object(rules) as unknown as z.ZodType<MapFine>)
