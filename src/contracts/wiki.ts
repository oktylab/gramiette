import { z } from 'zod'

export const WIKI_GROUPS = ['energy', 'food', 'micros', 'supplements', 'body', 'app'] as const

const WikiPage = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  group: z.enum(WIKI_GROUPS),
  updated: z.string(),
  /** Markdown */
  body: z.string(),
})
export type WikiPage = z.infer<typeof WikiPage>

const WikiRef = z.object({
  authors: z.string(),
  title: z.string(),
  journal: z.string(),
  year: z.number(),
  url: z.string(),
  /** a free PDF, when there is one */
  pdf: z.string().nullable(),
  type: z.string(),
  /** how much of it was read for the article */
  read: z.enum(['full', 'abstract']),
  finding: z.string(),
})
export type WikiRef = z.infer<typeof WikiRef>

export const Wiki = z.object({
  pages: z.array(WikiPage),
  /** by the key an article names */
  refs: z.record(z.string(), WikiRef),
})
export type Wiki = z.infer<typeof Wiki>
