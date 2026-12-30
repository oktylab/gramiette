import { messages as all } from './messages.gen'

type Pair = readonly [en: string, fr: string]

export const messages = all satisfies Record<string, Pair>
