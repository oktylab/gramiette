import { expect, it } from 'vitest'
import { titleFor } from '@/components/shell/titleFor'

it.each([
  ['Vitamin C', 'Vitamin C · Portion'],
  ['\n  Vitamin C\n    in food ', 'Vitamin C in food · Portion'],
  ['   ', 'Portion'],
  [undefined, 'Portion'],
  ['Portion', 'Portion'],
])('the document under the heading %j is called %s', (heading, title) => {
  expect(titleFor(heading)).toBe(title)
})
