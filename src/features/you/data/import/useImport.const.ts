import type { FoundItem } from './FoundItem'
import type { Source } from './sources/Source'

export type Stage =
  | { is: 'apps' }
  | { is: 'reading'; source: Source; file: string }
  | { is: 'adding'; source: Source; count: number }
  | { is: 'found'; source: Source; items: FoundItem[]; picked: ReadonlySet<string> }

export const APPS: Stage = { is: 'apps' }
