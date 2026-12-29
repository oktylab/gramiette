import { z } from 'zod'
import { ACTIVITY_LIMITS, SLOPES, TRACK } from '@/config/activity'
import { EXERCISES } from '@/domain/activity'
import { named } from './typed'

const { exercises, kg, kmh, legs, lengths, nameLength, places, poolM, sets, slope, times } = ACTIVITY_LIMITS

export const Seconds = z.number().min(0).max(ACTIVITY_LIMITS.seconds)
const Share = z.number().min(0).max(1)
const Version = z.literal(1)
export const Name = named(nameLength)

const GymExercise = z
  .object({
    id: z.enum(EXERCISES),
    name: Name.optional(),
    sets: z.array(z.object({ kg: z.number().min(0).max(kg), times: z.number().int().min(1).max(times) })).max(sets),
  })
  .refine(({ id, name }) => (id === 'own') === (name !== undefined), 'Only an exercise of your own has a name')

export const ActivityDetail = z.discriminatedUnion('way', [
  z.object({
    way: z.literal('route'),
    v: Version,
    outline: z.array(z.tuple([Share, Share])).max(TRACK.outlinePoints),
    bySlope: z.array(z.number().min(0)).max((2 * SLOPES.most) / SLOPES.step + 1),
  }),
  z.object({ way: z.literal('gym'), v: Version, exercises: z.array(GymExercise).max(exercises) }),
  z.object({ way: z.literal('reps'), v: Version, sets: z.array(z.number().int().min(1).max(times)).max(sets) }),
  z.object({ way: z.literal('rounds'), v: Version, rounds: z.array(Seconds).max(sets) }),
  z.object({
    way: z.literal('pool'),
    v: Version,
    poolM: z.number().min(poolM.least).max(poolM.most),
    lengths: z.number().int().min(0).max(lengths),
  }),
  z.object({
    way: z.literal('mill'),
    v: Version,
    legs: z
      .array(z.object({ at: Seconds, kmh: z.number().min(0).max(kmh), slope: z.number().min(0).max(slope) }))
      .min(1)
      .max(legs),
  }),
])

const Lat = z.number().min(-90).max(90)
const Lon = z.number().min(-180).max(180)
const Height = z.number().min(-1000).max(20_000).nullable()
const Places = z.array(z.number().int().min(0)).max(places)

const isEven = (...lists: unknown[][]): boolean => lists.every(({ length }) => length === lists[0]?.length)

export const Track = z
  .object({
    v: Version,
    t: z.array(Seconds).max(places),
    lat: z.array(Lat),
    lon: z.array(Lon),
    h: z.array(Height),
    after: Places,
    air: z.boolean(),
  })
  .refine(({ t, lat, lon, h }) => isEven(t, lat, lon, h), 'Each place needs all of its figures')

export const Fixes = z
  .object({
    t: z.array(Seconds).max(places),
    lat: z.array(Lat),
    lon: z.array(Lon),
    h: z.array(Height),
    acc: z.array(z.number().min(0)),
    air: z.array(z.number().min(200).max(1200).nullable()),
    speed: z.array(z.number().min(0).nullable()),
    after: Places,
  })
  .refine(
    ({ t, lat, lon, h, acc, air, speed }) => isEven(t, lat, lon, h, acc, air, speed),
    'Each place needs all of its figures',
  )
