import { z } from 'zod'

export const ClockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const Plan = z.object({
  schedule: z
    .object({
      times: z.array(z.string()),
      /** 0 is Sunday, 6 Saturday; none means every day */
      days: z.array(z.number()),
      servings: z.number(),
    })
    .nullable(),
  /** false: paused */
  active: z.boolean(),
})

export const StackLine = z.object({
  id: z.guid(),
  userId: z.guid(),
  supplementId: z.guid(),
  ...Plan.shape,
  favourite: z.boolean(),
  countsTowardTotals: z.boolean(),
  notes: z.string().nullable(),
  /** the plans before this one, each up to and with its day */
  past: z.array(Plan.extend({ until: z.iso.date() })),
  createdAt: z.iso.datetime(),
})
export type StackLine = z.infer<typeof StackLine>
