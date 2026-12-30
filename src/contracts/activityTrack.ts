import { z } from 'zod'
import { ACTIVITY_LIMITS, ADDED } from '@/config/activity'
import { STRETCH_IS } from '@/domain/activity'

const { places, corrections } = ACTIVITY_LIMITS

export const Seconds = z.number().min(0).max(ACTIVITY_LIMITS.seconds)
const Version = z.literal(1)
const Lat = z.number().min(-90).max(90)
const Lon = z.number().min(-180).max(180)
const Height = z.number().min(-1000).max(20_000).nullable()
const Places = z.array(z.number().int().min(0)).max(places)

const isEven = (...lists: unknown[][]): boolean => lists.every(({ length }) => length === lists[0]?.length)

export const Track = z
  .object({
    v: Version,
    /** a way has two places at least */
    t: z.array(Seconds).min(2).max(places),
    lat: z.array(Lat),
    lon: z.array(Lon),
    h: z.array(Height),
    after: Places,
    air: z.boolean(),
    moved: Places.optional(),
  })
  .refine(({ t, lat, lon, h }) => isEven(t, lat, lon, h), 'Each place needs all of its figures')

const Street = z
  .object({ kind: z.string().max(20), lat: z.array(Lat), lon: z.array(Lon) })
  .refine(({ lat, lon }) => isEven(lat, lon), 'Each corner needs both of its figures')

export const Fixes = z
  .object({
    t: z.array(Seconds).max(places),
    lat: z.array(Lat),
    lon: z.array(Lon),
    h: z.array(Height),
    acc: z.array(z.number().min(0)),
    air: z.array(z.number().min(200).max(1200).nullable()),
    speed: z.array(z.number().min(0).nullable()),
    heading: z.array(z.number().min(0).max(360).nullable()).optional(),
    ground: z.array(Height).optional(),
    after: Places,
    line: z.enum(['air', 'satellites']).optional(),
    streets: z.array(Street).max(places).optional(),
  })
  .refine(
    ({ t, lat, lon, h, acc, air, speed, heading = t, ground = t }) =>
      isEven(t, lat, lon, h, acc, air, speed, heading, ground),
    'Each place needs all of its figures',
  )

const PlaceNumber = z
  .number()
  .int()
  .min(-ADDED.places)
  .max(places + ADDED.places)
const over = { from: PlaceNumber, to: PlaceNumber, sure: z.literal(true).optional() }

const Told = z.object({
  ...over,
  is: z.enum([...STRETCH_IS, 'recorded']),
  put: z.object({ at: PlaceNumber, lat: Lat, lon: Lon }).optional(),
})
const Timed = z.object({ ...over, is: z.literal('took'), seconds: Seconds, moves: z.enum(['before', 'after']) })

export const Corrections = z.array(z.discriminatedUnion('is', [Told, Timed])).max(corrections)
