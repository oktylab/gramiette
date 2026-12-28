import { messages as all } from './messages.gen'

type Pair = readonly [en: string, fr: string]

// Every text in both languages side by side, so a missing translation does not compile.
export const messages = all satisfies Record<string, Pair>
