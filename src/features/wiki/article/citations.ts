import type { WikiRef } from '@/contracts/wiki'

// The studies a page cites, with their numbers on it.
export interface Citations {
  refs: Record<string, WikiRef>
  /** cited here and known, in the order of their numbers */
  keys: string[]
  onOpen: (source: WikiRef) => void
}
