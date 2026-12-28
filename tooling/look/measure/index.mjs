import { boxes } from './boxes.mjs'
import { edges, gaps } from './columns.mjs'
import { controls, names } from './rows.mjs'
import { Screen } from './Screen.mjs'
import { overlaps, texts } from './texts.mjs'

export { tooWide } from './wide.mjs'

// What an eye calls sloppy, measured on the page that is open. Each check answers in sentences.
export function measure() {
  const screen = new Screen()
  for (const check of [texts, boxes, names, controls, gaps, edges, overlaps]) check(screen)
  return screen.found
}
