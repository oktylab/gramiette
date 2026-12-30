import type { ShownWay } from './way/shownWay'

// px at the top for the status bar and a button.
export const TOP = 60
// The same each time, because React compares.
export const NO_PARTS: ShownWay['parts'] = []
export const NO_RAW: ShownWay['raw'] = []
export const NOTHING = {
  at: null,
  again: null,
  unsure: null,
  marked: null,
  focus: null,
  bendable: null,
  touch: null,
  isLive: false,
  began: null,
}
