import { z } from 'zod'
import { PHONE_BACKUP } from '@/frontend/config/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const PhoneBackup = z.object({
  every: z.enum(PHONE_BACKUP.every).default('off'),
  keep: z.number().int().min(1).max(365).default(7),
  folder: z.string().nullable().default(null),
  lastAt: z.number().nullable().default(null),
  error: z
    .object({ code: z.enum(PHONE_BACKUP.problems), at: z.number() })
    .nullable()
    .default(null),
})

export type PhoneBackup = z.infer<typeof PhoneBackup>
