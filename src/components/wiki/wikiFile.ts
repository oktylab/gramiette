import { z } from 'zod'

export const WIKI_GROUPS = ['energy', 'food', 'micros', 'supplements', 'body', 'app'] as const

export type WikiPage = z.infer<typeof WikiPage>

const WikiPage = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  group: z.enum(WIKI_GROUPS),
  updated: z.string(),
  body: z.string(),
})

export type WikiRef = z.infer<typeof WikiRef>

const WikiRef = z.object({
  authors: z.string(),
  title: z.string(),
  journal: z.string(),
  year: z.number(),
  url: z.string(),
  pdf: z.string().nullable(),
  type: z.string(),
  read: z.enum(['full', 'abstract']),
  finding: z.string(),
})

export const Wiki = z.object({
  pages: z.array(WikiPage),
  refs: z.record(z.string(), WikiRef),
})

export type Wiki = z.infer<typeof Wiki>
