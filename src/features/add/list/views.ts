export const VIEWS = ['recent', 'library'] as const

export type View = (typeof VIEWS)[number]
