import { z } from 'zod'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const YouFtbActivity = z.object({
  workout: z.object({
    uuid: z.string().nullish(),
    start: z.number(),
    end: z.number(),
    workoutTypeId: z.string().nullish(),
    distance: z.number().nullish(),
  }),
  pauses: z.array(z.object({ endDate: z.number(), userInitiated: z.boolean().nullish() })).nullish(),
  samples: z
    .array(
      z.object({
        timestamp: z.number(),
        latitude: z.number(),
        longitude: z.number(),
        elevation: z.number().nullish(),
        elevationMSL: z.number().nullish(),
      }),
    )
    .nullish(),
})

export type YouFtbActivity = z.infer<typeof YouFtbActivity>
